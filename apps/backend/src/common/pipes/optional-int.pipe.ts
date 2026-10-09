import {
  ArgumentMetadata,
  BadRequestException,
  Injectable,
  PipeTransform,
} from '@nestjs/common';

/**
 * Convierte un parámetro numérico opcional de la query string.
 *
 * Motivo: el `ValidationPipe` global usa `enableImplicitConversion`, que ante
 * un `@Query('limit') limit?: number` ausente producía `NaN` en lugar de
 * `undefined`. Como `NaN` no es `undefined`, el valor por defecto del
 * parámetro nunca se aplicaba y llegaba a Prisma como `take: NaN`, que fallaba
 * con «Argument `take` is missing».
 */
@Injectable()
export class OptionalIntPipe implements PipeTransform<unknown, number | undefined> {
  constructor(
    private readonly options: { min?: number; max?: number } = {},
  ) {}

  transform(value: unknown, metadata: ArgumentMetadata): number | undefined {
    // El ValidationPipe global corre antes que los pipes de parámetro y, con
    // `enableImplicitConversion`, ya ha convertido el valor ausente en NaN.
    // Por eso NaN se trata aquí como "no enviado".
    if (
      value === undefined ||
      value === null ||
      value === '' ||
      (typeof value === 'number' && Number.isNaN(value))
    ) {
      return undefined;
    }

    const parsed = Number(value);

    if (!Number.isFinite(parsed)) {
      throw new BadRequestException(
        `${metadata.data ?? 'parámetro'} debe ser un número`,
      );
    }

    const int = Math.trunc(parsed);

    if (this.options.min !== undefined && int < this.options.min) {
      throw new BadRequestException(
        `${metadata.data ?? 'parámetro'} debe ser >= ${this.options.min}`,
      );
    }

    if (this.options.max !== undefined && int > this.options.max) {
      throw new BadRequestException(
        `${metadata.data ?? 'parámetro'} debe ser <= ${this.options.max}`,
      );
    }

    return int;
  }
}
