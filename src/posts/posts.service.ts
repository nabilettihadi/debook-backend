import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Post } from '../entities/post.entity';
import { Like } from '../entities/like.entity';
import { User } from '../entities/user.entity';
import { NotificationType } from '../entities/notification.entity';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class PostsService {
  constructor(
    @InjectRepository(Post)
    private postsRepository: Repository<Post>,
    @InjectRepository(Like)
    private likesRepository: Repository<Like>,
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    private notificationsService: NotificationsService,
    private dataSource: DataSource,
  ) {}

  async createLike(postId: string, userId: string): Promise<Like> {
    // Check if post exists
    const post = await this.postsRepository.findOne({ where: { id: postId } });
    if (!post) {
      throw new NotFoundException('Post not found');
    }

    // Check if user exists
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Check if like already exists
    const existingLike = await this.likesRepository.findOne({
      where: { postId, userId },
    });
    if (existingLike) {
      throw new ConflictException('User has already liked this post');
    }

    // Create like
    const like = this.likesRepository.create({
      userId,
      postId,
    });
    const savedLike = await this.likesRepository.save(like);

    // Queue notification asynchronously if the like is not from the post author
    if (post.authorId !== userId) {
      await this.notificationsService.createNotification({
        recipientId: post.authorId,
        actorId: userId,
        postId,
        type: NotificationType.LIKE,
      });
    }

    return savedLike;
  }

  async removeLike(postId: string, userId: string): Promise<void> {
    const like = await this.likesRepository.findOne({
      where: { postId, userId },
    });
    if (!like) {
      throw new NotFoundException('Like not found');
    }

    await this.likesRepository.remove(like);
  }

  async getPostWithCounters(postId: string): Promise<any> {
    const post = await this.postsRepository.findOne({
      where: { id: postId },
      relations: ['author'],
    });
    if (!post) {
      throw new NotFoundException('Post not found');
    }

    // Get counters using efficient queries
    const [likesCount, commentsCount] = await Promise.all([
      this.likesRepository.count({ where: { postId } }),
      // For now, using a placeholder for comments count
      // In a real app, you'd have a comments table
      Promise.resolve(0),
    ]);

    return {
      id: post.id,
      content: post.content,
      author: {
        id: post.author.id,
        username: post.author.username,
        displayName: post.author.displayName,
      },
      likesCount,
      commentsCount,
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
    };
  }

  async createPost(content: string, authorId: string): Promise<Post> {
    const post = this.postsRepository.create({
      content,
      authorId,
    });
    return this.postsRepository.save(post);
  }
}
