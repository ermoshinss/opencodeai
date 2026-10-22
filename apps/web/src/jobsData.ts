export type EducationLevel = "среднее" | "среднее специальное" | "высшее" | "магистратура";

export const EDUCATION_LEVELS: EducationLevel[] = [
  "среднее",
  "среднее специальное",
  "высшее",
  "магистратура",
];

export interface Vacancy {
  id: string;
  title: string;
  company: string;
  city: string;
  salary_from: number;
  salary_to: number;
  experience_years: number;
  required_skills: string[];
  education: EducationLevel;
  description: string;
  published_at: string;
}

export interface JobUser {
  id: string;
  name: string;
  email: string;
  created_at: string;
}

export interface Resume {
  id: string;
  user_id: string;
  title: string;
  skills: string[];
  years_experience: number;
  education: EducationLevel;
  summary: string;
  updated_at: string;
}

export type OfferStatus = "new" | "viewed" | "applied" | "rejected";

export interface RecruiterOffer {
  id: string;
  vacancy_id: string;
  recruiter: string;
  company: string;
  message: string;
  status: OfferStatus;
  created_at: string;
}

export type RecommendationStatus = "pending" | "applied" | "deferred";

export interface Recommendation {
  id: string;
  priority: "high" | "medium" | "low";
  block: string;
  text: string;
  effect: number;
  status: RecommendationStatus;
}

export interface AnalysisResult {
  id: string;
  resume_id: string;
  vacancy_id: string;
  score: number;
  confidence: number;
  blocks: { skills: number; experience: number; education: number };
  matched_skills: string[];
  missing_skills: string[];
  commentary: string;
  recommendations: Recommendation[];
  created_at: string;
  status: "ready" | "stale";
}

export const VACANCIES: Vacancy[] = [
  {
    id: "138420761",
    title: "Frontend-разработчик (React + Angular) с интересом к ИИ",
    company: "Первый ОФД",
    city: "Москва",
    salary_from: 200_000,
    salary_to: 350_000,
    experience_years: 2,
    required_skills: ["React", "TypeScript", "JavaScript", "Angular", "CSS", "HTML"],
    education: "высшее",
    description:
      "Разработка UI, поддержка и развитие веб-приложений, работа с React и Angular, интерес к ИИ-направлению.",
    published_at: "2026-10-17T15:00:00",
  },
  {
    id: "134717822",
    title: "Стажер Frontend-разработчик",
    company: "Bellerage",
    city: "Москва",
    salary_from: 40_000,
    salary_to: 60_000,
    experience_years: 0,
    required_skills: ["JavaScript", "React", "HTML", "CSS", "Git"],
    education: "высшее",
    description:
      "Обучение и практика в реальных проектах, верстка и разработка компонентов на React, работа с Git.",
    published_at: "2026-10-17T14:40:00",
  },
  {
    id: "137936825",
    title: "Fullstack программист-разработчик WEB-приложений (NodeJS, React, PostgreSQL)",
    company: "Сбер. IT",
    city: "Москва",
    salary_from: 250_000,
    salary_to: 320_000,
    experience_years: 3,
    required_skills: ["React", "TypeScript", "Node.js", "PostgreSQL", "REST API"],
    education: "высшее",
    description:
      "Разработка fullstack-решений в экосистеме Сбер, бэкенд на Node.js, фронт на React, работа с PostgreSQL.",
    published_at: "2026-10-17T14:00:00",
  },
  {
    id: "138530035",
    title: "Senior fullstack-разработчик (Node.js, React.js)",
    company: "Сбер. IT",
    city: "Москва",
    salary_from: 400_000,
    salary_to: 500_000,
    experience_years: 5,
    required_skills: ["React", "TypeScript", "Node.js", "NestJS", "PostgreSQL", "Docker"],
    education: "высшее",
    description:
      "Проектирование и разработка высоконагруженных сервисов, code review, архитектурные решения.",
    published_at: "2026-10-17T13:20:00",
  },
  {
    id: "138555122",
    title: "Middle Fullstack разработчик (React+Spring)",
    company: "FunFlow (ООО Мобильные Игровые Решения)",
    city: "Москва",
    salary_from: 180_000,
    salary_to: 280_000,
    experience_years: 3,
    required_skills: ["React", "TypeScript", "Java", "Spring Boot", "PostgreSQL"],
    education: "высшее",
    description:
      "Разработка игровых и веб-платформ, интеграции, поддержка микросервисной архитектуры.",
    published_at: "2026-10-17T12:50:00",
  },
];

export const OFFER_STATUS_LABEL: Record<OfferStatus, string> = {
  new: "Новое",
  viewed: "Просмотрено",
  applied: "Принято",
  rejected: "Отклонено",
};

export const OFFER_STATUS_CLASS: Record<OfferStatus, string> = {
  new: "badge badge-new",
  viewed: "badge",
  applied: "badge badge-ok",
  rejected: "badge badge-danger",
};

export const PRIORITY_LABEL: Record<Recommendation["priority"], string> = {
  high: "высокий",
  medium: "средний",
  low: "низкий",
};

export const PRIORITY_CLASS: Record<Recommendation["priority"], string> = {
  high: "badge badge-danger",
  medium: "badge badge-warn",
  low: "badge",
};

const norm = (value: string) => value.trim().toLowerCase();
const eduRank = (value: EducationLevel) => EDUCATION_LEVELS.indexOf(value);
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export const formatSalary = (v: Vacancy) =>
  `${v.salary_from.toLocaleString("ru-RU")} – ${v.salary_to.toLocaleString("ru-RU")} ₽`;

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export const tone = (score: number) => (score >= 70 ? "good" : score >= 40 ? "warn" : "danger");

export const uid = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

function buildAnalysis(resume: Resume, vacancy: Vacancy): AnalysisResult {
  const matched = vacancy.required_skills.filter((skill) =>
    resume.skills.some((own) => norm(own) === norm(skill)),
  );
  const missing = vacancy.required_skills.filter(
    (skill) => !resume.skills.some((own) => norm(own) === norm(skill)),
  );

  const skillsPct = vacancy.required_skills.length
    ? matched.length / vacancy.required_skills.length
    : 1;
  const expPct = Math.min(resume.years_experience / Math.max(vacancy.experience_years, 1), 1);
  const eduDiff = eduRank(resume.education) - eduRank(vacancy.education);
  const eduPct = eduDiff >= 0 ? 1 : Math.max(0.3, 1 + eduDiff * 0.3);

  const blocks = {
    skills: Math.round(skillsPct * 100),
    experience: Math.round(expPct * 100),
    education: Math.round(eduPct * 100),
  };

  const base = 0.5 * skillsPct + 0.3 * expPct + 0.2 * eduPct;
  const jitter = Math.random() * 10 - 5;
  const score = clamp(Math.round(base * 100 + jitter), 5, 98);
  const confidence = Math.round((0.78 + Math.random() * 0.17) * 100) / 100;

  const id = uid("a");
  const recommendations: Recommendation[] = [];
  let recNum = 0;
  const rec = (
    priority: Recommendation["priority"],
    block: string,
    text: string,
    effect: number,
  ) => {
    recommendations.push({
      id: `${id}-r${++recNum}`,
      priority,
      block,
      text,
      effect,
      status: "pending",
    });
  };

  for (const skill of missing.slice(0, 3)) {
    rec(
      "high",
      "Навыки",
      `Вакансия требует «${skill}», а в резюме он не указан. Добавьте навыок в ключевые компетенции и подкрепите примером задачи, где вы его применяли.`,
      2 + Math.floor(Math.random() * 3),
    );
  }
  if (resume.years_experience < vacancy.experience_years) {
    rec(
      "high",
      "Опыт",
      `Опыт ${resume.years_experience} лет меньше требуемых ${vacancy.experience_years}. Вынесите в начало релевантные проекты и добавьте периоды работы, близкие к вакансии.`,
      4 + Math.floor(Math.random() * 3),
    );
  }
  if (eduDiff < 0) {
    rec(
      "medium",
      "Образование",
      `В вакансии указано «${vacancy.education}», в резюме — «${resume.education}». Укажите повышение квалификации, курсы или обучение в процессе, если оно есть.`,
      2 + Math.floor(Math.random() * 2),
    );
  }
  rec(
    "medium",
    "Опыт",
    "Добавьте в последний опыт достижения с цифрами (охват, выручка, сроки) — такие формулировки сильнее коррелируют с вакансией.",
    3,
  );
  rec(
    "low",
    "Формулировки",
    "Уберите общие фразы вроде «коммуникабельный» и «стрессоустойчивый» — замените их на конкретные обязанности и результаты.",
    2,
  );

  const expText =
    resume.years_experience >= vacancy.experience_years
      ? `Опыт ${resume.years_experience} лет покрывает требуемые ${vacancy.experience_years}.`
      : `Опыт ${resume.years_experience} лет меньше требуемых ${vacancy.experience_years} — это снижает оценку блока опыта.`;
  const missingText = missing.length
    ? `Основной разрыв: ${missing.slice(0, 3).join(", ")}.`
    : "Разрывов по навыкам нет.";
  const commentary =
    `Резюме «${resume.title}» закрывает ${matched.length} из ${vacancy.required_skills.length} ключевых навыков вакансии «${vacancy.title}» (${vacancy.company}). ` +
    `${expText} ${missingText} ` +
    `Итоговая оценка соответствия — ${score}% с уверенностью ${Math.round(confidence * 100)}%.`;

  return {
    id,
    resume_id: resume.id,
    vacancy_id: vacancy.id,
    score,
    confidence,
    blocks,
    matched_skills: matched,
    missing_skills: missing,
    commentary,
    recommendations: recommendations.slice(0, 6),
    created_at: new Date().toISOString(),
    status: "ready",
  };
}

export function requestAnalysis(resume: Resume, vacancy: Vacancy): Promise<AnalysisResult> {
  const delay = 1500 + Math.random() * 900;
  return new Promise((resolve) => {
    setTimeout(() => resolve(buildAnalysis(resume, vacancy)), delay);
  });
}

export const INITIAL_USERS: JobUser[] = [
  { id: "u1", name: "Алексей Иванов", email: "alexey@example.ru", created_at: "2026-09-12T10:00:00" },
  { id: "u2", name: "Мария Петрова", email: "maria@example.ru", created_at: "2026-09-20T12:30:00" },
  { id: "u3", name: "Олег Сидоров", email: "oleg@example.ru", created_at: "2026-10-05T09:15:00" },
];

export const INITIAL_RESUMES: Resume[] = [
  {
    id: "r1",
    user_id: "u1",
    title: "Frontend-инженер",
    skills: ["React", "TypeScript", "CSS", "GraphQL", "Redux"],
    years_experience: 6,
    education: "высшее",
    summary: "6 лет в продуктах: SPA на React/TS, дизайн-системы, наставничество.",
    updated_at: "2026-10-15T11:00:00",
  },
  {
    id: "r2",
    user_id: "u1",
    title: "Fullstack-профиль",
    skills: ["React", "Node.js", "PostgreSQL"],
    years_experience: 5,
    education: "высшее",
    summary: "Опыт полного цикла: фронт, API на Node, реляционные схемы.",
    updated_at: "2026-10-10T15:20:00",
  },
  {
    id: "r3",
    user_id: "u2",
    title: "Python-разработчик",
    skills: ["Python", "FastAPI", "PostgreSQL", "Docker"],
    years_experience: 4,
    education: "высшее",
    summary: "Микросервисы и API, интеграции, контейнеризация, тесты.",
    updated_at: "2026-10-16T09:40:00",
  },
];

export const INITIAL_OFFERS: RecruiterOffer[] = [
  {
    id: "o1",
    vacancy_id: "138420761",
    recruiter: "Ирина Ковалёва",
    company: "Первый ОФД",
    message: "Здравствуйте! Вакансия «Frontend-разработчик (React + Angular)» — приглашаем на собеседование.",
    status: "new",
    created_at: "2026-10-16T10:00:00",
  },
  {
    id: "o2",
    vacancy_id: "137936825",
    recruiter: "Дмитрий Смирнов",
    company: "Сбер. IT",
    message: "Отклик на ваш профиль, готовы обсудить формат работы.",
    status: "viewed",
    created_at: "2026-10-15T14:20:00",
  },
  {
    id: "o3",
    vacancy_id: "134717822",
    recruiter: "Анна Волкова",
    company: "Bellerage",
    message: "Стажёрская программа: рады обсудить условия.",
    status: "applied",
    created_at: "2026-10-13T16:05:00",
  },
  {
    id: "o4",
    vacancy_id: "138530035",
    recruiter: "Павел Кузнецов",
    company: "Сбер. IT",
    message: "К сожалению, профиль не полностью соответствует требуемому уровню.",
    status: "rejected",
    created_at: "2026-10-12T12:00:00",
  },
];
