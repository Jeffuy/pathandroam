const authors = {
  "mara-vale": {
    name: "Mara Vale",
    role: "Travel writer",
    initials: "MV",
    href: "/authors/mara-vale",
    bio: "I write Path & Roam under the pen name Mara Vale, bringing together route research, practical comparisons and clearly identified firsthand notes.",
  },
};

export function getAuthor(authorKey) {
  return authors[authorKey] || null;
}
