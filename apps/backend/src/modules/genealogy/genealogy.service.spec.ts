import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { GenealogyService } from './genealogy.service';
import { PrismaService } from '../../database/prisma/prisma.service';

/**
 * El servicio de genealogía opera sobre los modelos de Prisma
 * (`user`, `userHierarchyClosure`), no sobre SQL crudo.
 */
describe('GenealogyService', () => {
  let service: GenealogyService;

  const mockPrismaService = {
    user: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
    },
    userHierarchyClosure: {
      findMany: jest.fn(),
      count: jest.fn(),
    },
  };

  const buildUser = (overrides: Record<string, any> = {}) => ({
    id: 'user-1',
    fullName: 'Carlos Rodríguez',
    email: 'carlos@example.com',
    role: 'LIDER',
    points: 100,
    hierarchyLevel: 0,
    recruitedBy: null,
    currentRank: null,
    createdAt: new Date(),
    ...overrides,
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GenealogyService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<GenealogyService>(GenealogyService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getTree', () => {
    it('construye el árbol con los descendientes directos', async () => {
      const root = buildUser();
      const child = buildUser({
        id: 'user-2',
        fullName: 'Ana Gómez',
        email: 'ana@example.com',
        hierarchyLevel: 1,
        recruitedBy: 'user-1',
      });

      mockPrismaService.user.findUnique.mockResolvedValue(root);
      mockPrismaService.userHierarchyClosure.findMany.mockResolvedValue([
        { ancestorId: 'user-1', descendantId: 'user-2', depth: 1, descendant: child },
      ]);
      // hijos directos de la raíz, luego del hijo
      mockPrismaService.user.count
        .mockResolvedValueOnce(1) // directChildren raíz
        .mockResolvedValue(0);
      mockPrismaService.user.findMany
        .mockResolvedValueOnce([child])
        .mockResolvedValue([]);

      const tree = await service.getTree('campaign-1', 'user-1');

      expect(tree.id).toBe('user-1');
      expect(tree.totalDescendants).toBe(1);
      expect(tree.children).toHaveLength(1);
      expect(tree.children![0].id).toBe('user-2');
    });

    it('lanza NotFound si el usuario no existe', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(service.getTree('campaign-1', 'missing')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getPath', () => {
    it('devuelve la ruta desde la raíz hasta el usuario', async () => {
      const child = buildUser({
        id: 'user-2',
        fullName: 'Ana Gómez',
        hierarchyLevel: 1,
        recruitedBy: 'user-1',
      });
      const root = buildUser();

      mockPrismaService.user.findUnique
        .mockResolvedValueOnce(child)
        .mockResolvedValueOnce(root);
      mockPrismaService.userHierarchyClosure.count.mockResolvedValue(0);
      mockPrismaService.user.count.mockResolvedValue(0);

      const path = await service.getPath('user-2');

      expect(path.map((n) => n.id)).toEqual(['user-1', 'user-2']);
    });
  });

  describe('searchInTree', () => {
    it('filtra descendientes por nombre o email', async () => {
      const match = buildUser({
        id: 'user-3',
        fullName: 'María García',
        email: 'maria@example.com',
        hierarchyLevel: 2,
        recruitedBy: 'user-1',
      });

      mockPrismaService.userHierarchyClosure.findMany.mockResolvedValue([
        { ancestorId: 'user-1', descendantId: 'user-3', depth: 2, descendant: match },
      ]);
      mockPrismaService.userHierarchyClosure.count.mockResolvedValue(0);
      mockPrismaService.user.count.mockResolvedValue(0);
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      const results = await service.searchInTree('user-1', 'maría');

      expect(results).toHaveLength(1);
      expect(results[0].user.fullName).toBe('María García');
    });

    it('no devuelve nada si no hay coincidencias', async () => {
      mockPrismaService.userHierarchyClosure.findMany.mockResolvedValue([]);

      const results = await service.searchInTree('user-1', 'inexistente');

      expect(results).toHaveLength(0);
    });
  });
});
