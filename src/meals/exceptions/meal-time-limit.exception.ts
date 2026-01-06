import { HttpException, HttpStatus } from '@nestjs/common';

export class MealTimeLimitException extends HttpException {
  constructor(mealType: 'lunch' | 'snacks', time: string) {
    super(
      {
        statusCode: HttpStatus.FORBIDDEN,
        message: `Cannot update ${mealType} after ${time}. Please update your attendance before the cutoff time.`,
        error: 'Meal Time Limit Exceeded',
      },
      HttpStatus.FORBIDDEN,
    );
  }
}
