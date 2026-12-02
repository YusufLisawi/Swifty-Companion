// Turns the raw JSON from GET /v2/users/:login into a clean User object.
// The API can miss fields or send null, so every value goes through a "read" helper
// that returns a safe default instead of crashing.

// Any JSON object, before we know what is inside.
export type Json = Record<string, unknown>;

export type Skill = {
  name: string;
  level: number;
  percentage: number;
};

export type Project = {
  name: string;
  finalMark: number | null;
  validated: boolean;
};

export type User = {
  login: string;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  imageUrl: string;
  wallet: number;
  correctionPoints: number;
  cursusName: string;
  level: number;
  skills: Skill[];
  projects: Project[];
};

// Text value, or "-" when it is empty.
export function readText(value: unknown): string {
  if (value === null || value === undefined || value === '') {
    return '-';
  }
  return String(value);
}

// Number value, or 0 when it is not a number.
export function readNumber(value: unknown): number {
  if (typeof value === 'number' && !isNaN(value)) {
    return value;
  }
  return 0;
}

// JSON object, or {} when it is not an object.
export function readObject(value: unknown): Json {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    return value as Json;
  }
  return {};
}

// List, or [] when it is not a list.
export function readArray(value: unknown): unknown[] {
  if (Array.isArray(value)) {
    return value;
  }
  return [];
}

// Skill levels go from 0 to 20, so level 10 = 50%.
export function skillPercentage(level: number): number {
  let percent = (level / 20) * 100;
  if (percent > 100) {
    percent = 100;
  }
  return percent;
}

// A student can have several cursus (Piscine, 42cursus...).
// We show the main one, 42cursus (id 21). If missing, we take the last one.
export function chooseCursus(cursusList: unknown[]): Json {
  let chosen: Json = {};
  for (let i = 0; i < cursusList.length; i++) {
    const cursus = readObject(cursusList[i]);
    if (cursus.cursus_id === 21) {
      return cursus;
    }
    chosen = cursus;
  }
  return chosen;
}

export function parseUser(json: unknown): User {
  const data = readObject(json);

  let imageUrl = '';
  const image = readObject(data.image);
  // The "medium" version is enough for the avatar and much lighter than the full picture.
  const versions = readObject(image.versions);
  if (typeof versions.medium === 'string') {
    imageUrl = versions.medium;
  } else if (typeof image.link === 'string') {
    imageUrl = image.link;
  }

  // location is null when the student is not on a campus computer.
  let location = 'Unavailable';
  if (data.location !== null && data.location !== undefined) {
    location = readText(data.location);
  }

  const cursus = chooseCursus(readArray(data.cursus_users));
  const cursusName = readText(readObject(cursus.cursus).name);
  const level = readNumber(cursus.level);

  const skills: Skill[] = [];
  const rawSkills = readArray(cursus.skills);
  for (let i = 0; i < rawSkills.length; i++) {
    const skill = readObject(rawSkills[i]);
    const skillLevel = readNumber(skill.level);
    skills.push({
      name: readText(skill.name),
      level: skillLevel,
      percentage: skillPercentage(skillLevel),
    });
  }

  // Keep only finished projects, passed AND failed ("validated?" tells which).
  const projects: Project[] = [];
  const rawProjects = readArray(data.projects_users);
  for (let i = 0; i < rawProjects.length; i++) {
    const projectUser = readObject(rawProjects[i]);
    if (projectUser.status !== 'finished') {
      continue;
    }
    let mark: number | null = null;
    const finalMark = projectUser.final_mark;
    if (typeof finalMark === 'number') {
      mark = finalMark;
    }
    projects.push({
      name: readText(readObject(projectUser.project).name),
      finalMark: mark,
      validated: projectUser['validated?'] === true,
    });
  }

  return {
    login: readText(data.login),
    fullName: readText(data.displayname),
    email: readText(data.email),
    phone: readText(data.phone),
    location: location,
    imageUrl: imageUrl,
    wallet: readNumber(data.wallet),
    correctionPoints: readNumber(data.correction_point),
    cursusName: cursusName,
    level: level,
    skills: skills,
    projects: projects,
  };
}
