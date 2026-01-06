import { 
  Controller, 
  Post, 
  Get, 
  Delete, 
  Param, 
  Body, 
  UseGuards, 
  Request,
  HttpCode,
  HttpStatus,
  ValidationPipe
} from '@nestjs/common';
import { PostsService } from './posts.service';
import { UserIdGuard } from '../common/user-id/user-id.guard';
import { IsString, IsNotEmpty } from 'class-validator';

class CreatePostDto {
  @IsString()
  @IsNotEmpty()
  content: string;
}

@Controller('v1/posts')
@UseGuards(UserIdGuard)
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Post(':id/like')
  @HttpCode(HttpStatus.CREATED)
  async likePost(@Param('id') postId: string, @Request() req) {
    const userId = req.user.id;
    const like = await this.postsService.createLike(postId, userId);
    
    return {
      success: true,
      data: {
        id: like.id,
        postId: like.postId,
        userId: like.userId,
        createdAt: like.createdAt,
      },
    };
  }

  @Delete(':id/like')
  @HttpCode(HttpStatus.OK)
  async unlikePost(@Param('id') postId: string, @Request() req) {
    const userId = req.user.id;
    await this.postsService.removeLike(postId, userId);
    
    return {
      success: true,
      message: 'Like removed successfully',
    };
  }

  @Get(':id')
  async getPost(@Param('id') postId: string) {
    const post = await this.postsService.getPostWithCounters(postId);
    
    return {
      success: true,
      data: post,
    };
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createPost(@Body(ValidationPipe) createPostDto: CreatePostDto, @Request() req) {
    const userId = req.user.id;
    const post = await this.postsService.createPost(createPostDto.content, userId);
    
    return {
      success: true,
      data: {
        id: post.id,
        content: post.content,
        authorId: post.authorId,
        createdAt: post.createdAt,
      },
    };
  }
}
