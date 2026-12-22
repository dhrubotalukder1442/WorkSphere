-- AlterTable
ALTER TABLE "employees" ADD COLUMN     "team_leader_id" INTEGER;

-- AddForeignKey
ALTER TABLE "employees" ADD CONSTRAINT "employees_team_leader_id_fkey" FOREIGN KEY ("team_leader_id") REFERENCES "employees"("employee_id") ON DELETE SET NULL ON UPDATE CASCADE;
