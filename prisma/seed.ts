import { prisma } from "../src/lib/db";
import { seedDemoCompany } from "../src/lib/demo-seed";

async function main() {
  const shouldReset = process.argv.includes("--reset");
  const company = await seedDemoCompany({ reset: shouldReset });
  console.log(
    `Seeded fictional demo company "${company.name}" (${company.slug}) [reset=${shouldReset}]`
  );
}

main()
  .catch((error) => {
    console.error("Failed to seed database:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
