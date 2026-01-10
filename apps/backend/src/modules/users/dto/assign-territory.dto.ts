import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsArray } from 'class-validator';

export class AssignTerritoryDto {
  @ApiProperty({
    description: 'User ID',
    example: 'clxxx',
  })
  @IsString()
  userId: string;

  @ApiProperty({
    description: 'Territory IDs to assign',
    example: ['territory_1', 'territory_2'],
    type: [String],
  })
  @IsArray()
  @IsString({ each: true })
  territoryIds: string[];
}
