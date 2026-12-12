const authors = {
  "mara-vale": {
    name: "Mara Vale",
    role: "Travel writer",
    initials: "MV",
    href: "/authors/mara-vale",
    bio: "I write Path & Roam as Mara Vale. I like journeys you can make under your own steam, with time for the places between the stops.",
  },
};

export function getAuthor(authorKey) {
  return authors[authorKey] || null;
}
