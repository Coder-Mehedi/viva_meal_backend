import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitSchema0123456789012 implements MigrationInterface {
  name = 'InitSchema0123456789012';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create enums if they don't exist
    const hasUserRoleEnum = await queryRunner.hasColumn('users', 'role');
    if (!hasUserRoleEnum) {
      await queryRunner.query(`
        DO $$ BEGIN
          CREATE TYPE "users_role_enum" AS ENUM ('employee', 'admin');
        EXCEPTION
          WHEN duplicate_object THEN null;
        END $$;
      `);
    }

    const hasMenuTypeEnum = await queryRunner.hasColumn('menus', 'type');
    if (!hasMenuTypeEnum) {
      await queryRunner.query(`
        DO $$ BEGIN
          CREATE TYPE "menus_type_enum" AS ENUM ('lunch', 'snacks');
        EXCEPTION
          WHEN duplicate_object THEN null;
        END $$;
      `);
    }

    const hasGuestMealTypeEnum = await queryRunner.hasColumn('guests', 'mealType');
    if (!hasGuestMealTypeEnum) {
      await queryRunner.query(`
        DO $$ BEGIN
          CREATE TYPE "guests_mealtype_enum" AS ENUM ('lunch', 'snacks', 'both');
        EXCEPTION
          WHEN duplicate_object THEN null;
        END $$;
      `);
    }

    // Create tables if they don't exist
    const departmentsTable = await queryRunner.hasTable('departments');
    if (!departmentsTable) {
      await queryRunner.query(`
        CREATE TABLE "departments" (
          "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          "name" VARCHAR(255) NOT NULL UNIQUE,
          "createdAt" TIMESTAMP DEFAULT now(),
          "updatedAt" TIMESTAMP DEFAULT now()
        )
      `);
    }

    const foodTagsTable = await queryRunner.hasTable('food_tags');
    if (!foodTagsTable) {
      await queryRunner.query(`
        CREATE TABLE "food_tags" (
          "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          "name" VARCHAR(255) NOT NULL UNIQUE,
          "createdAt" TIMESTAMP DEFAULT now(),
          "updatedAt" TIMESTAMP DEFAULT now()
        )
      `);
    }

    const usersTable = await queryRunner.hasTable('users');
    if (!usersTable) {
      await queryRunner.query(`
        CREATE TABLE "users" (
          "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          "email" VARCHAR(255) UNIQUE,
          "phone" VARCHAR(255),
          "name" VARCHAR(255) NOT NULL,
          "password" VARCHAR(255) NOT NULL,
          "role" "users_role_enum" DEFAULT 'employee',
          "defaultLunch" BOOLEAN DEFAULT true,
          "defaultSnacks" BOOLEAN DEFAULT true,
          "isActive" BOOLEAN DEFAULT true,
          "departmentId" UUID,
          "createdAt" TIMESTAMP DEFAULT now(),
          "updatedAt" TIMESTAMP DEFAULT now(),
          CONSTRAINT "fk_users_department" FOREIGN KEY ("departmentId") REFERENCES "departments"("id") ON DELETE SET NULL
        )
      `);
    }

    const userAversionsTable = await queryRunner.hasTable('user_aversions');
    if (!userAversionsTable) {
      await queryRunner.query(`
        CREATE TABLE "user_aversions" (
          "userId" UUID NOT NULL,
          "foodTagId" UUID NOT NULL,
          PRIMARY KEY ("userId", "foodTagId"),
          CONSTRAINT "fk_user_aversions_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE,
          CONSTRAINT "fk_user_aversions_food_tag" FOREIGN KEY ("foodTagId") REFERENCES "food_tags"("id") ON DELETE CASCADE
        )
      `);
    }

    const menusTable = await queryRunner.hasTable('menus');
    if (!menusTable) {
      await queryRunner.query(`
        CREATE TABLE "menus" (
          "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          "date" DATE NOT NULL,
          "type" "menus_type_enum" NOT NULL,
          "items" TEXT NOT NULL,
          "createdAt" TIMESTAMP DEFAULT now(),
          "updatedAt" TIMESTAMP DEFAULT now()
        )
      `);
    }

    const menuFoodTagsTable = await queryRunner.hasTable('menu_food_tags');
    if (!menuFoodTagsTable) {
      await queryRunner.query(`
        CREATE TABLE "menu_food_tags" (
          "menuId" UUID NOT NULL,
          "foodTagId" UUID NOT NULL,
          PRIMARY KEY ("menuId", "foodTagId"),
          CONSTRAINT "fk_menu_food_tags_menu" FOREIGN KEY ("menuId") REFERENCES "menus"("id") ON DELETE CASCADE,
          CONSTRAINT "fk_menu_food_tags_food_tag" FOREIGN KEY ("foodTagId") REFERENCES "food_tags"("id") ON DELETE CASCADE
        )
      `);
    }

    const mealAttendancesTable = await queryRunner.hasTable('meal_attendances');
    if (!mealAttendancesTable) {
      await queryRunner.query(`
        CREATE TABLE "meal_attendances" (
          "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          "userId" UUID NOT NULL,
          "date" DATE NOT NULL,
          "isLunch" BOOLEAN DEFAULT false,
          "isSnacks" BOOLEAN DEFAULT false,
          "createdAt" TIMESTAMP DEFAULT now(),
          "updatedAt" TIMESTAMP DEFAULT now(),
          CONSTRAINT "fk_meal_attendances_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE,
          CONSTRAINT "uq_meal_attendances_user_date" UNIQUE ("userId", "date")
        )
      `);
    }

    const holidaysTable = await queryRunner.hasTable('holidays');
    if (!holidaysTable) {
      await queryRunner.query(`
        CREATE TABLE "holidays" (
          "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          "date" DATE NOT NULL UNIQUE,
          "description" VARCHAR(255),
          "createdAt" TIMESTAMP DEFAULT now(),
          "updatedAt" TIMESTAMP DEFAULT now()
        )
      `);
    }

    const guestsTable = await queryRunner.hasTable('guests');
    if (!guestsTable) {
      await queryRunner.query(`
        CREATE TABLE "guests" (
          "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          "userId" UUID NOT NULL,
          "guestName" VARCHAR(255) NOT NULL,
          "guestEmail" VARCHAR(255),
          "guestPhone" VARCHAR(255),
          "date" DATE NOT NULL,
          "mealType" "guests_mealtype_enum" NOT NULL,
          "notes" TEXT,
          "createdAt" TIMESTAMP DEFAULT now(),
          "updatedAt" TIMESTAMP DEFAULT now(),
          CONSTRAINT "fk_guests_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE
        )
      `);
    }

    const passwordResetsTable = await queryRunner.hasTable('password_resets');
    if (!passwordResetsTable) {
      await queryRunner.query(`
        CREATE TABLE "password_resets" (
          "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          "userId" UUID NOT NULL,
          "token" VARCHAR(255) NOT NULL UNIQUE,
          "expiresAt" TIMESTAMP NOT NULL,
          "used" BOOLEAN DEFAULT false,
          "createdAt" TIMESTAMP DEFAULT now(),
          CONSTRAINT "fk_password_resets_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE
        )
      `);
    }

    // Create indexes if they don't exist
    const indexes = [
      { name: 'idx_users_email', table: 'users', column: 'email' },
      { name: 'idx_meal_attendances_date', table: 'meal_attendances', column: 'date' },
      { name: 'idx_menus_date', table: 'menus', column: 'date' },
      { name: 'idx_guests_date', table: 'guests', column: 'date' },
      { name: 'idx_holidays_date', table: 'holidays', column: 'date' },
    ];

    for (const index of indexes) {
      const indexExists = await queryRunner.query(`
        SELECT EXISTS (
          SELECT 1 FROM pg_indexes
          WHERE tablename = '${index.table}'
          AND indexname = '${index.name}'
        )
      `);

      if (!indexExists[0].exists) {
        await queryRunner.query(`
          CREATE INDEX "${index.name}" ON "${index.table}"("${index.column}")
        `);
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_holidays_date"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_guests_date"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_menus_date"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_meal_attendances_date"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_users_email"`);

    // Drop tables
    await queryRunner.query(`DROP TABLE IF EXISTS "password_resets" CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS "guests" CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS "holidays" CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS "meal_attendances" CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS "menu_food_tags" CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS "menus" CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS "user_aversions" CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS "users" CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS "food_tags" CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS "departments" CASCADE`);

    // Drop enums
    await queryRunner.query(`DROP TYPE IF EXISTS "guests_mealtype_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "menus_type_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "users_role_enum"`);
  }
}
