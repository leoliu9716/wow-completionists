import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../app/generated/prisma/client";

const adapter = new PrismaNeon({ connectionString: process.env.DIRECT_URL! });
const prisma = new PrismaClient({ adapter });

const achievements = [
  {
    id: 8,
    name: "Level 10",
    category: "Character",
    points: 10,
    description: "Reach level 10.",
  },
  {
    id: 513,
    name: "The Keymaster",
    category: "Dungeons & Raids",
    points: 10,
    description: "Obtain the key to every door in Azeroth.",
  },
  {
    id: 747,
    name: "What a Long, Strange Trip It's Been",
    category: "World Events",
    points: 50,
    description: "Complete the seasonal world event achievements.",
  },
  {
    id: 1786,
    name: "Loremaster of Eastern Kingdoms",
    category: "Quests",
    points: 10,
    description: "Complete the required quests in Eastern Kingdoms.",
  },
  {
    id: 2142,
    name: "Glory of the Raider",
    category: "Dungeons & Raids",
    points: 25,
    description: "Complete the meta-achievement for 10-player Naxxramas.",
  },
  {
    id: 2802,
    name: "Insane in the Membrane",
    category: "Reputation",
    points: 10,
    description: "Raise all required reputations to Exalted or beyond.",
  },
  {
    id: 4944,
    name: "A Realm First! Fall of the Lich King",
    category: "Dungeons & Raids",
    points: 25,
    description: "First guild on your realm to defeat the Lich King.",
  },
  {
    id: 7530,
    name: "Ahead of the Curve: Garrosh Hellscream",
    category: "Dungeons & Raids",
    points: 10,
    description: "Defeat Garrosh Hellscream on Heroic difficulty before the next major content patch.",
  },
  {
    id: 14459,
    name: "Ahead of the Curve: Sylvanas Windrunner",
    category: "Dungeons & Raids",
    points: 10,
    description: "Defeat Sylvanas Windrunner on Heroic difficulty before the next major content patch.",
  },
  {
    id: 15259,
    name: "Cutting Edge: Raszageth the Storm-Eater",
    category: "Dungeons & Raids",
    points: 25,
    description: "Defeat Raszageth on Mythic difficulty before the next tier releases.",
  },
];

const characters = [
  {
    name: "Lichdoll",
    realm: "illidan",
    faction: "HORDE" as const,
    class: "DEATH_KNIGHT" as const,
    level: 80,
  },
  {
    name: "Stormcaller",
    realm: "area-52",
    faction: "HORDE" as const,
    class: "SHAMAN" as const,
    level: 80,
  },
  {
    name: "Brightblade",
    realm: "stormrage",
    faction: "ALLIANCE" as const,
    class: "PALADIN" as const,
    level: 80,
  },
  {
    name: "Shadowweave",
    realm: "tichondrius",
    faction: "HORDE" as const,
    class: "WARLOCK" as const,
    level: 78,
  },
  {
    name: "Ironforge",
    realm: "whisperwind",
    faction: "ALLIANCE" as const,
    class: "WARRIOR" as const,
    level: 80,
  },
];

// Achievements assigned to each character with randomised past completion dates
const completionMap: Record<string, number[]> = {
  "Lichdoll:illidan": [8, 513, 747, 2142, 4944],
  "Stormcaller:area-52": [8, 1786, 2802],
  "Brightblade:stormrage": [8, 747, 7530, 14459],
  "Shadowweave:tichondrius": [8, 2142, 15259],
  "Ironforge:whisperwind": [8, 1786, 2802, 14459],
};

function randomPastDate(maxDaysAgo: number): Date {
  return new Date(Date.now() - Math.random() * maxDaysAgo * 24 * 60 * 60 * 1000);
}

async function main() {
  console.log("Seeding achievements...");
  for (const ach of achievements) {
    await prisma.achievement.upsert({
      where: { id: ach.id },
      update: {},
      create: ach,
    });
  }
  console.log(`  ${achievements.length} achievements upserted`);

  console.log("Seeding characters...");
  for (const char of characters) {
    await prisma.character.upsert({
      where: { name_realm: { name: char.name, realm: char.realm } },
      update: { lastSeenAt: new Date() },
      create: { ...char, lastSeenAt: new Date() },
    });
  }
  console.log(`  ${characters.length} characters upserted`);

  console.log("Seeding character achievements...");
  let linkCount = 0;
  for (const [key, achIds] of Object.entries(completionMap)) {
    const [name, realm] = key.split(":");
    const character = await prisma.character.findUnique({
      where: { name_realm: { name, realm } },
    });
    if (!character) continue;

    for (const achId of achIds) {
      await prisma.characterAchievement.upsert({
        where: {
          characterId_achievementId: {
            characterId: character.id,
            achievementId: achId,
          },
        },
        update: {},
        create: {
          characterId: character.id,
          achievementId: achId,
          completedAt: randomPastDate(730),
        },
      });
      linkCount++;
    }
  }
  console.log(`  ${linkCount} character-achievement links upserted`);
  console.log("Done.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
