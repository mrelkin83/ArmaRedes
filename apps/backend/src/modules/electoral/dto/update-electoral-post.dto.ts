import { PartialType } from '@nestjs/swagger';
import { CreateElectoralPostDto } from './create-electoral-post.dto';

export class UpdateElectoralPostDto extends PartialType(CreateElectoralPostDto) {}
