import { IsString, IsBoolean, IsOptional, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AssignPermissionDto {
  @ApiProperty({ description: 'User ID to assign permission to' })
  @IsString()
  @IsNotEmpty()
  userId: string;

  @ApiProperty({ description: 'Permission code (e.g., users.create)' })
  @IsString()
  @IsNotEmpty()
  permissionCode: string;

  @ApiProperty({ description: 'Grant (true) or deny (false) the permission' })
  @IsBoolean()
  granted: boolean;

  @ApiProperty({ description: 'Reason for permission change', required: false })
  @IsString()
  @IsOptional()
  reason?: string;
}

export class RemovePermissionDto {
  @ApiProperty({ description: 'User ID to remove permission from' })
  @IsString()
  @IsNotEmpty()
  userId: string;

  @ApiProperty({ description: 'Permission code to remove' })
  @IsString()
  @IsNotEmpty()
  permissionCode: string;
}

export class CheckPermissionDto {
  @ApiProperty({ description: 'User ID to check' })
  @IsString()
  @IsNotEmpty()
  userId: string;

  @ApiProperty({ description: 'Permission code to check' })
  @IsString()
  @IsNotEmpty()
  permissionCode: string;
}

export class CheckMultiplePermissionsDto {
  @ApiProperty({ description: 'User ID to check' })
  @IsString()
  @IsNotEmpty()
  userId: string;

  @ApiProperty({ description: 'Array of permission codes to check', type: [String] })
  @IsString({ each: true })
  permissionCodes: string[];
}
