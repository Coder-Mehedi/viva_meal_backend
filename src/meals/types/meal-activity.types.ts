/**
 * Type definitions for meal activity responses
 */

export interface MealData {
  meal_type: number;
  meal_status: MealStatus[];
}

export interface MealStatus {
  status: boolean;
  guest_count: number;
  penalty?: boolean;
  penaltyScore?: number;
}

export interface EmployeeDetail {
  date: string;
  holiday: boolean;
  meal: MealData[];
}

export interface MealActivityResponse {
  employee_id: string;
  employee_name: string;
  employee_details: EmployeeDetail[];
}
