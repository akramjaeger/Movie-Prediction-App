import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Default ML model
  await prisma.mLModel.upsert({
    where: { version: "v1.0.0" },
    update: {},
    create: {
      id: "model_000000000001",
      name: "Movie Success Classifier",
      version: "v1.0.0",
      algorithm: "Random Forest",
      evaluationScore: 0.84,
      status: "ACTIVE",
    },
  });

  // Admin user (email: admin@cinepredict.local | password: admin123)
  const passwordHash = await bcrypt.hash("admin123", 10);

  await prisma.user.upsert({
    where: { email: "admin@cinepredict.local" },
    update: {},
    create: {
      id: "user_000000000001",
      name: "Admin User",
      email: "admin@cinepredict.local",
      passwordHash,
      role: "ADMIN",
      emailVerified: true,
      emailVerifiedAt: new Date(),
    },
  });

  // Regular demo user
  const demoPasswordHash = await bcrypt.hash("demo1234", 10);
  const demoUser = await prisma.user.upsert({
    where: { email: "demo@cinepredict.local" },
    update: {},
    create: {
      id: "user_000000000002",
      name: "Demo User",
      email: "demo@cinepredict.local",
      passwordHash: demoPasswordHash,
      role: "USER",
      emailVerified: true,
      emailVerifiedAt: new Date(),
    },
  });

  // Filler movie data
  const movies = [
    {
      title: "The Last Horizon",
      description:
        "A sci-fi epic about humanity's search for a new home among the stars.",
      genre: ["Sci-Fi", "Adventure", "Drama"],
      budget: 120000000,
      duration: 145,
      releaseDate: new Date("2024-03-15T00:00:00Z"),
      language: "en",
      country: "US",
      rating: "PG-13",
      cast: ["Chris Evans", "Zendaya", "Mahershala Ali"],
      director: "Denis Villeneuve",
      productionCompany: "Legendary Pictures",
      actorScore: 85,
      actualRevenue: 450000000,
      userId: demoUser.id,
    },
    {
      title: "Midnight Run",
      description:
        "A gritty crime thriller about a bounty hunter and his unpredictable target.",
      genre: ["Action", "Comedy", "Crime"],
      budget: 45000000,
      duration: 110,
      releaseDate: new Date("2023-11-10T00:00:00Z"),
      language: "en",
      country: "US",
      rating: "R",
      cast: ["Ryan Gosling", "Emma Stone", "Brad Pitt"],
      director: "Guy Ritchie",
      productionCompany: "Warner Bros",
      actorScore: 78,
      actualRevenue: 210000000,
      userId: demoUser.id,
    },
    {
      title: "Summer in Paris",
      description:
        "A romantic comedy about two strangers who meet during a rainy summer in Paris.",
      genre: ["Romance", "Comedy", "Drama"],
      budget: 18000000,
      duration: 105,
      releaseDate: new Date("2024-06-20T00:00:00Z"),
      language: "en",
      country: "FR",
      rating: "PG-13",
      cast: ["Lily-Rose Depp", "Timothée Chalamet", "Marion Cotillard"],
      director: "Céline Sciamma",
      productionCompany: "Pathé",
      actorScore: 72,
      actualRevenue: 95000000,
      userId: demoUser.id,
    },
    {
      title: "Deep Silence",
      description:
        "A psychological horror film set in an isolated research facility beneath the ocean.",
      genre: ["Horror", "Mystery", "Thriller"],
      budget: 32000000,
      duration: 98,
      releaseDate: new Date("2023-10-27T00:00:00Z"),
      language: "en",
      country: "US",
      rating: "R",
      cast: ["Anya Taylor-Joy", "Willem Dafoe", "Florence Pugh"],
      director: "Robert Eggers",
      productionCompany: "A24",
      actorScore: 80,
      actualRevenue: 140000000,
      userId: demoUser.id,
    },
    {
      title: "Rise of the Titans",
      description:
        "A fantasy adventure following a young warrior destined to awaken ancient titans.",
      genre: ["Fantasy", "Action", "Adventure"],
      budget: 200000000,
      duration: 155,
      releaseDate: new Date("2024-12-01T00:00:00Z"),
      language: "en",
      country: "US",
      rating: "PG-13",
      cast: ["Henry Cavill", "Gal Gadot", "Dwayne Johnson"],
      director: "James Wan",
      productionCompany: "DC Studios",
      actorScore: 88,
      actualRevenue: 890000000,
      userId: demoUser.id,
    },
    {
      title: "The Silent Classroom",
      description:
        "A drama based on true events about students who stage a silent protest in 1950s East Germany.",
      genre: ["Drama", "History"],
      budget: 12000000,
      duration: 122,
      releaseDate: new Date("2023-08-18T00:00:00Z"),
      language: "de",
      country: "DE",
      rating: "PG",
      cast: ["Tom Schilling", "Emma Bading", "Lena Urzendowsky"],
      director: "Lars Kraume",
      productionCompany: "Wüste Film",
      actorScore: 68,
      actualRevenue: 42000000,
      userId: demoUser.id,
    },
    {
      title: "Neon Nights",
      description:
        "A synthwave-inspired action film about a street racer in a cyberpunk metropolis.",
      genre: ["Action", "Sci-Fi", "Thriller"],
      budget: 65000000,
      duration: 118,
      releaseDate: new Date("2024-09-05T00:00:00Z"),
      language: "en",
      country: "US",
      rating: "PG-13",
      cast: ["John David Washington", "Margot Robbie", "Idris Elba"],
      director: "Joe Russo",
      productionCompany: "Amazon Studios",
      actorScore: 75,
      actualRevenue: 280000000,
      userId: demoUser.id,
    },
    {
      title: "The Last Page",
      description:
        "A mystery thriller about a librarian who discovers a book that predicts deaths.",
      genre: ["Mystery", "Thriller", "Drama"],
      budget: 22000000,
      duration: 109,
      releaseDate: new Date("2023-12-08T00:00:00Z"),
      language: "en",
      country: "UK",
      rating: "R",
      cast: ["Tilda Swinton", "Benedict Cumberbatch", "Carey Mulligan"],
      director: "Guillermo del Toro",
      productionCompany: "Searchlight Pictures",
      actorScore: 82,
      actualRevenue: 185000000,
      userId: demoUser.id,
    },
  ];

  for (const movie of movies) {
    await prisma.movie.create({
      data: {
        ...movie,
        genre: movie.genre,
        cast: movie.cast,
      },
    });
  }

  console.log("Seed complete:");
  console.log("  - Admin: admin@cinepredict.local / admin123");
  console.log("  - Demo user: demo@cinepredict.local / demo1234");
  console.log(`  - Movies seeded: ${movies.length}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
