import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

import {
  EDUCATION_LEVELS,
  INITIAL_OFFERS,
  INITIAL_RESUMES,
  INITIAL_USERS,
  OFFER_STATUS_CLASS,
  OFFER_STATUS_LABEL,
  PRIORITY_CLASS,
  PRIORITY_LABEL,
  VACANCIES,
  formatDate,
  formatSalary,
  requestAnalysis,
  tone,
  uid,
} from "./jobsData";
import type {
  AnalysisResult,
  EducationLevel,
  JobUser,
  OfferStatus,
  RecruiterOffer,
  Recommendation,
  RecommendationStatus,
  Resume,
} from "./jobsData";

type JobsSection = "vacancies" | "users" | "offers" | "analysis" | "recommendations";

const JOBS_SECTIONS: { key: JobsSection; title: string }[] = [
  { key: "vacancies", title: "Вакансии" },
  { key: "users", title: "Пользователи и резюме" },
  { key: "offers", title: "Предложения рекрутеров" },
  { key: "analysis", title: "Анализ соответствия" },
  { key: "recommendations", title: "Рекомендации" },
];

export default function JobsScreen({ onBack }: { onBack: () => void }) {
  const [section, setSection] = useState<JobsSection>("vacancies");
  const [users, setUsers] = useState<JobUser[]>(INITIAL_USERS);
  const [resumes, setResumes] = useState<Resume[]>(INITIAL_RESUMES);
  const [offers, setOffers] = useState<RecruiterOffer[]>(INITIAL_OFFERS);
  const [analyses, setAnalyses] = useState<AnalysisResult[]>([]);
  const [pair, setPair] = useState<{ resume_id: string; vacancy_id: string } | null>(null);

  const newOffers = offers.filter((o) => o.status === "new").length;
  const pendingRecs = analyses
    .filter((a) => a.status === "ready")
    .flatMap((a) => a.recommendations)
    .filter((r) => r.status === "pending").length;

  const openPair = (resumeId: string, vacancyId: string) => {
    setPair({ resume_id: resumeId, vacancy_id: vacancyId });
    setSection("analysis");
  };

  const createUser = (name: string, email: string) => {
    setUsers((prev) => [
      ...prev,
      { id: uid("u"), name, email, created_at: new Date().toISOString() },
    ]);
  };

  const attachResume = (resume: Omit<Resume, "id" | "updated_at">) => {
    setResumes((prev) => [
      ...prev,
      { ...resume, id: uid("r"), updated_at: new Date().toISOString() },
    ]);
  };

  const setOfferStatus = (id: string, status: OfferStatus) => {
    setOffers((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
  };

  const onAnalysisDone = (result: AnalysisResult) => {
    setAnalyses((prev) => [
      result,
      ...prev.map((a) =>
        a.resume_id === result.resume_id && a.vacancy_id === result.vacancy_id
          ? { ...a, status: "stale" as const }
          : a,
      ),
    ]);
    setPair(null);
  };

  const setRecStatus = (analysisId: string, recId: string, status: RecommendationStatus) => {
    setAnalyses((prev) =>
      prev.map((a) =>
        a.id === analysisId
          ? {
              ...a,
              recommendations: a.recommendations.map((r) =>
                r.id === recId ? { ...r, status } : r,
              ),
            }
          : a,
      ),
    );
  };

  return (
    <div className="access-layout">
      <aside className="sidebar">
        <button className="ghost" onClick={onBack}>
          ← Назад
        </button>
        <div className="sidebar-title">Поиск работы</div>
        {JOBS_SECTIONS.map((s) => (
          <button
            key={s.key}
            className={section === s.key ? "nav-item active" : "nav-item"}
            onClick={() => setSection(s.key)}
          >
            {s.title}
            {s.key === "offers" && newOffers > 0 && (
              <span className="badge badge-new">{newOffers}</span>
            )}
            {s.key === "recommendations" && pendingRecs > 0 && (
              <span className="badge badge-warn">{pendingRecs}</span>
            )}
          </button>
        ))}
      </aside>
      <main className="access-content">
        {section === "vacancies" && (
          <VacanciesSection
            resumes={resumes}
            onAnalyze={(vacancyId) =>
              openPair(resumes[0]?.id ?? "", vacancyId)
            }
          />
        )}
        {section === "users" && (
          <UsersSection
            users={users}
            resumes={resumes}
            onCreateUser={createUser}
            onAttachResume={attachResume}
          />
        )}
        {section === "offers" && (
          <OffersSection
            offers={offers}
            onStatus={setOfferStatus}
            onOpenVacancy={() => setSection("vacancies")}
          />
        )}
        {section === "analysis" && (
          <AnalysisSection
            users={users}
            resumes={resumes}
            analyses={analyses}
            pair={pair}
            onPairConsumed={() => setPair(null)}
            onDone={onAnalysisDone}
          />
        )}
        {section === "recommendations" && (
          <RecommendationsSection
            analyses={analyses}
            resumes={resumes}
            onStatus={setRecStatus}
            onOpenAnalysis={openPair}
          />
        )}
      </main>
    </div>
  );
}

function VacanciesSection({
  resumes,
  onAnalyze,
}: {
  resumes: Resume[];
  onAnalyze: (vacancyId: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("all");
  const [salaryFrom, setSalaryFrom] = useState("");
  const [experience, setExperience] = useState("any");

  const cities = useMemo(
    () => Array.from(new Set(VACANCIES.map((v) => v.city))),
    [],
  );

  const filtered = VACANCIES.filter((v) => {
    const q = query.trim().toLowerCase();
    if (q) {
      const haystack = `${v.title} ${v.company} ${v.required_skills.join(" ")}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    if (city !== "all" && v.city !== city) return false;
    if (salaryFrom && v.salary_to < Number(salaryFrom)) return false;
    if (experience === "junior" && v.experience_years > 2) return false;
    if (experience === "middle" && (v.experience_years < 3 || v.experience_years > 4)) return false;
    if (experience === "senior" && v.experience_years < 5) return false;
    return true;
  });

  return (
    <section className="panel">
      <h2>Поиск вакансий</h2>
        <div className="filters">
          <input
            placeholder="Должность, компания или навык"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select value={city} onChange={(e) => setCity(e.target.value)}>
            <option value="all">Все города</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="number"
            placeholder="Зарплата от"
            value={salaryFrom}
            onChange={(e) => setSalaryFrom(e.target.value)}
          />
          <select value={experience} onChange={(e) => setExperience(e.target.value)}>
            <option value="any">Любой опыт</option>
            <option value="junior">До 2 лет</option>
            <option value="middle">3–4 года</option>
            <option value="senior">От 5 лет</option>
          </select>
        </div>
        {filtered.length === 0 ? (
          <p className="muted">По вашему запросу ничего не найдено — измените фильтры.</p>
        ) : (
          <div className="vacancy-list">
            {filtered.map((v) => (
              <article className="vacancy-card" key={v.id}>
                <div className="vacancy-head">
                  <div>
                    <div className="vacancy-title">{v.title}</div>
                    <div className="muted">
                      {v.company} · {v.city} · опыт от {v.experience_years} лет
                    </div>
                  </div>
                  <div className="salary">{formatSalary(v)}</div>
                </div>
                <p className="muted">{v.description}</p>
                <div className="chips">
                  {v.required_skills.map((s) => (
                    <span className="chip" key={s}>
                      {s}
                    </span>
                  ))}
                </div>
                <div className="row vacancy-actions">
                  <button
                    disabled={resumes.length === 0}
                    title={
                      resumes.length === 0
                        ? "Сначала прикрепите резюме в разделе «Пользователи и резюме»"
                        : undefined
                    }
                    onClick={() => onAnalyze(v.id)}
                  >
                    Анализировать
                  </button>
                  <span className="muted">опубликовано {formatDate(v.published_at)}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
  );
}

function UsersSection({
  users,
  resumes,
  onCreateUser,
  onAttachResume,
}: {
  users: JobUser[];
  resumes: Resume[];
  onCreateUser: (name: string, email: string) => void;
  onAttachResume: (resume: Omit<Resume, "id" | "updated_at">) => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (users.some((u) => u.email === email.trim().toLowerCase())) {
      setError("Пользователь с таким email уже существует");
      return;
    }
    setError("");
    onCreateUser(name.trim(), email.trim().toLowerCase());
    setName("");
    setEmail("");
  };

  return (
    <section className="panel">
      <h2>Пользователи и резюме</h2>
      <p className="muted">
        Администрирование соискателей: создание пользователей и прикрепление резюме для анализа.
      </p>
      <form className="row" onSubmit={submit}>
        <input
          placeholder="Имя"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <input
          placeholder="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <button type="submit">Создать пользователя</button>
      </form>
      {error && <div className="error-card">{error}</div>}
      <table>
        <thead>
          <tr>
            <th>Имя</th>
            <th>Email</th>
            <th>Резюме</th>
            <th>Создан</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {users.map((u) => {
            const own = resumes.filter((r) => r.user_id === u.id);
            const open = expanded === u.id;
            return (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td>
                  <code>{u.email}</code>
                </td>
                <td>{own.length}</td>
                <td className="muted">{formatDate(u.created_at)}</td>
                <td>
                  <button className="ghost" onClick={() => setExpanded(open ? null : u.id)}>
                    {open ? "Скрыть" : "Резюме"}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {expanded && (
        <ResumePanel
          user={users.find((u) => u.id === expanded)!}
          resumes={resumes.filter((r) => r.user_id === expanded)}
          onAttach={onAttachResume}
        />
      )}
    </section>
  );
}

function ResumePanel({
  user,
  resumes,
  onAttach,
}: {
  user: JobUser;
  resumes: Resume[];
  onAttach: (resume: Omit<Resume, "id" | "updated_at">) => void;
}) {
  const [title, setTitle] = useState("");
  const [skills, setSkills] = useState("");
  const [years, setYears] = useState("3");
  const [education, setEducation] = useState<EducationLevel>("высшее");
  const [summary, setSummary] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onAttach({
      user_id: user.id,
      title: title.trim(),
      skills: skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      years_experience: Number(years),
      education,
      summary: summary.trim(),
    });
    setTitle("");
    setSkills("");
    setSummary("");
  };

  return (
    <div className="subpanel">
      <h3>Резюме · {user.name}</h3>
      {resumes.length === 0 ? (
        <p className="muted">Резюме пока нет — прикрепите первое.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Название</th>
              <th>Навыки</th>
              <th>Опыт</th>
              <th>Обновлено</th>
            </tr>
          </thead>
          <tbody>
            {resumes.map((r) => (
              <tr key={r.id}>
                <td>{r.title}</td>
                <td>
                  <span className="muted">{r.skills.join(", ")}</span>
                </td>
                <td>{r.years_experience} лет</td>
                <td className="muted">{formatDate(r.updated_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <form className="row" onSubmit={submit}>
        <input
          placeholder="Название резюме"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        <input
          placeholder="Навыки через запятую"
          value={skills}
          onChange={(e) => setSkills(e.target.value)}
          required
        />
        <input
          type="number"
          min={0}
          max={50}
          value={years}
          onChange={(e) => setYears(e.target.value)}
          style={{ width: 90 }}
          title="Лет опыта"
          required
        />
        <select
          value={education}
          onChange={(e) => setEducation(e.target.value as EducationLevel)}
          style={{ maxWidth: 190 }}
        >
          {EDUCATION_LEVELS.map((lvl) => (
            <option key={lvl} value={lvl}>
              {lvl}
            </option>
          ))}
        </select>
        <button type="submit">Прикрепить резюме</button>
      </form>
      <input
        placeholder="Краткое описание (необязательно)"
        value={summary}
        onChange={(e) => setSummary(e.target.value)}
        className="full"
      />
    </div>
  );
}

function OffersSection({
  offers,
  onStatus,
  onOpenVacancy,
}: {
  offers: RecruiterOffer[];
  onStatus: (id: string, status: OfferStatus) => void;
  onOpenVacancy: (vacancyId: string) => void;
}) {
  const vacancy = (id: string) => VACANCIES.find((v) => v.id === id);
  return (
    <section className="panel">
      <h2>Предложения от рекрутеров</h2>
      <p className="muted">Отклики и приглашения по вашим вакансиям — статус меняется на месте.</p>
      {offers.length === 0 ? (
        <p className="muted">Предложений пока нет.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Вакансия</th>
              <th>Рекрутер</th>
              <th>Сообщение</th>
              <th>Дата</th>
              <th>Статус</th>
              <th>Действия</th>
            </tr>
          </thead>
          <tbody>
            {offers.map((o) => {
              const v = vacancy(o.vacancy_id);
              return (
                <tr key={o.id}>
                  <td>{v?.title ?? "—"}</td>
                  <td>
                    {o.recruiter}
                    <br />
                    <span className="muted">{o.company}</span>
                  </td>
                  <td className="muted">{o.message}</td>
                  <td className="muted">{formatDate(o.created_at)}</td>
                  <td>
                    <span className={OFFER_STATUS_CLASS[o.status]}>
                      {OFFER_STATUS_LABEL[o.status]}
                    </span>
                  </td>
                  <td>
                    <div className="row offer-actions">
                      {o.status === "new" && (
                        <button className="ghost" onClick={() => onStatus(o.id, "viewed")}>
                          Просмотрено
                        </button>
                      )}
                      {o.status !== "applied" && o.status !== "rejected" && (
                        <button onClick={() => onStatus(o.id, "applied")}>Принять</button>
                      )}
                      {o.status === "new" || o.status === "viewed" ? (
                        <button className="ghost" onClick={() => onStatus(o.id, "rejected")}>
                          Отклонить
                        </button>
                      ) : null}
                      <button className="ghost" onClick={() => onOpenVacancy(o.vacancy_id)}>
                        К вакансии
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}

function AnalysisSection({
  users,
  resumes,
  analyses,
  pair,
  onPairConsumed,
  onDone,
}: {
  users: JobUser[];
  resumes: Resume[];
  analyses: AnalysisResult[];
  pair: { resume_id: string; vacancy_id: string } | null;
  onPairConsumed: () => void;
  onDone: (result: AnalysisResult) => void;
}) {
  const [resumeId, setResumeId] = useState(pair?.resume_id || resumes[0]?.id || "");
  const [vacancyId, setVacancyId] = useState(pair?.vacancy_id || VACANCIES[0]?.id || "");
  const [running, setRunning] = useState(false);
  const [shownId, setShownId] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!pair) return;
    if (pair.resume_id) setResumeId(pair.resume_id);
    setVacancyId(pair.vacancy_id);
    setShownId(null);
    onPairConsumed();
  }, [pair, onPairConsumed]);

  const pairAnalyses = analyses.filter(
    (a) => a.resume_id === resumeId && a.vacancy_id === vacancyId,
  );
  const latest = pairAnalyses[0];
  const shown = pairAnalyses.find((a) => a.id === shownId) ?? latest;
  const resume = resumes.find((r) => r.id === resumeId);

  const run = () => {
    const targetResume = resumes.find((r) => r.id === resumeId);
    const targetVacancy = VACANCIES.find((v) => v.id === vacancyId);
    if (!targetResume || !targetVacancy) return;
    setRunning(true);
    setError("");
    requestAnalysis(targetResume, targetVacancy)
      .then((result) => {
        onDone(result);
        setShownId(result.id);
      })
      .catch(() => setError("Не удалось выполнить анализ"))
      .finally(() => setRunning(false));
  };

  if (resumes.length === 0) {
    return (
      <section className="panel">
        <h2>Анализ соответствия</h2>
        <p className="muted">
          Сначала прикрепите резюме в разделе «Пользователи и резюме» — анализ выполняется моделью
          по паре резюме + вакансия.
        </p>
      </section>
    );
  }

  return (
    <section className="panel">
      <h2>Анализ соответствия резюме и вакансии</h2>
      <p className="muted">
        Оценку ранга, разбивку по блокам и рекомендации считает LLM-модель: ответ приходит не
        мгновенно.
      </p>
      <div className="row">
        <select value={resumeId} onChange={(e) => setResumeId(e.target.value)}>
          {users.map((u) => {
            const own = resumes.filter((r) => r.user_id === u.id);
            if (own.length === 0) return null;
            return (
              <optgroup key={u.id} label={u.name}>
                {own.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </optgroup>
            );
          })}
        </select>
        <select value={vacancyId} onChange={(e) => setVacancyId(e.target.value)}>
          {VACANCIES.map((v) => (
            <option key={v.id} value={v.id}>
              {v.title} · {v.company}
            </option>
          ))}
        </select>
        <button disabled={running} onClick={run}>
          {running ? "Анализ…" : "Запустить анализ"}
        </button>
      </div>
      {error && <div className="error-card">{error}</div>}
      {running && (
        <div className="running">
          <span className="spinner" />
          Модель анализирует резюме «{resume?.title}» против вакансии… обычно это занимает
          несколько секунд
        </div>
      )}
      {shown && !running && (
        <AnalysisReport analysis={shown} isLatest={shown.id === latest?.id} />
      )}
      {!shown && !running && (
        <p className="muted">
          Для этой пары анализов ещё не было — нажмите «Запустить анализ».
        </p>
      )}
      {pairAnalyses.length > 0 && (
        <>
          <h3>История запусков по паре</h3>
          <table>
            <thead>
              <tr>
                <th>Время</th>
                <th>Ранк</th>
                <th>Уверенность</th>
                <th>Статус</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {pairAnalyses.map((a) => (
                <tr key={a.id}>
                  <td className="muted">{formatDate(a.created_at)}</td>
                  <td>{a.score}%</td>
                  <td className="muted">{Math.round(a.confidence * 100)}%</td>
                  <td>
                    {a.id === latest?.id ? (
                      <span className="badge badge-ok">текущий</span>
                    ) : (
                      <span className="badge">устарел</span>
                    )}
                  </td>
                  <td>
                    <button className="ghost" onClick={() => setShownId(a.id)}>
                      Показать
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}

function AnalysisReport({
  analysis,
  isLatest,
}: {
  analysis: AnalysisResult;
  isLatest: boolean;
}) {
  const blockLabels: { key: keyof AnalysisResult["blocks"]; title: string }[] = [
    { key: "skills", title: "Навыки" },
    { key: "experience", title: "Опыт" },
    { key: "education", title: "Образование" },
  ];
  const vacancy = VACANCIES.find((v) => v.id === analysis.vacancy_id);

  return (
    <div className="analysis-report">
      <div className={`rank rank-${tone(analysis.score)}`}>
        <div className="rank-score">{analysis.score}%</div>
        <div className="rank-bar">
          <div className={`rank-fill fill-${tone(analysis.score)}`} style={{ width: `${analysis.score}%` }} />
        </div>
        <div className="muted">
          соответствие
          <br />
          {vacancy ? `${vacancy.title} · ${vacancy.company}` : ""}
        </div>
      </div>
      {!isLatest && (
        <p>
          <span className="badge">показан устаревший результат</span>
        </p>
      )}
      <p className="muted">
        Уверенность модели: {Math.round(analysis.confidence * 100)}% ·{" "}
        {formatDate(analysis.created_at)}
      </p>

      <h3>Разбивка по блокам</h3>
      {blockLabels.map(({ key, title }) => (
        <div className="block-row" key={key}>
          <span>{title}</span>
          <div className="rank-bar">
            <div
              className={`rank-fill fill-${tone(analysis.blocks[key])}`}
              style={{ width: `${analysis.blocks[key]}%` }}
            />
          </div>
          <span className="muted">{analysis.blocks[key]}%</span>
        </div>
      ))}

      <h3>Навыки</h3>
      <p className="muted">Совпали с вакансией:</p>
      <div className="chips">
        {analysis.matched_skills.length === 0 && <span className="muted">нет совпадений</span>}
        {analysis.matched_skills.map((s) => (
          <span className="chip chip-matched" key={s}>
            {s}
          </span>
        ))}
      </div>
      <p className="muted">Отсутствуют в резюме:</p>
      <div className="chips">
        {analysis.missing_skills.length === 0 && (
          <span className="muted">все навыки вакансии покрыты</span>
        )}
        {analysis.missing_skills.map((s) => (
          <span className="chip chip-missing" key={s}>
            {s}
          </span>
        ))}
      </div>

      <div className="commentary">
        <div className="sidebar-title">Комментарий модели</div>
        <p>{analysis.commentary}</p>
      </div>
    </div>
  );
}

function RecommendationsSection({
  analyses,
  resumes,
  onStatus,
  onOpenAnalysis,
}: {
  analyses: AnalysisResult[];
  resumes: Resume[];
  onStatus: (analysisId: string, recId: string, status: RecommendationStatus) => void;
  onOpenAnalysis: (resumeId: string, vacancyId: string) => void;
}) {
  const ready = analyses.filter((a) => a.status === "ready" && a.recommendations.length > 0);

  if (ready.length === 0) {
    return (
      <section className="panel">
        <h2>Рекомендации по резюме</h2>
        <p className="muted">
          Запустите анализ в разделе «Анализ соответствия» — модель подготовит рекомендации, как
          исправить резюме под вакансию.
        </p>
      </section>
    );
  }

  const all = ready.flatMap((a) => a.recommendations);
  const applied = all.filter((r) => r.status === "applied").length;
  const deferred = all.filter((r) => r.status === "deferred").length;

  return (
    <section className="panel">
      <h2>Рекомендации по резюме</h2>
      <p className="muted">
        Сформировано моделью по результатам анализа. Исправлено {applied} из {all.length}
        {deferred > 0 && `, отложено ${deferred}`}.
      </p>
      {ready.map((a) => {
        const resume = resumes.find((r) => r.id === a.resume_id);
        const vacancy = VACANCIES.find((v) => v.id === a.vacancy_id);
        return (
          <div className="subpanel" key={a.id}>
            <div className="row rec-group-head">
              <strong>
                {resume?.title ?? "Резюме"} ↔ {vacancy?.title ?? "вакансия"}
              </strong>
              <span className="muted">анализ от {formatDate(a.created_at)}</span>
              <button
                className="ghost"
                onClick={() => onOpenAnalysis(a.resume_id, a.vacancy_id)}
              >
                Открыть анализ
              </button>
            </div>
            {a.recommendations.map((r) => (
              <RecCard key={r.id} rec={r} onStatus={(s) => onStatus(a.id, r.id, s)} />
            ))}
          </div>
        );
      })}
    </section>
  );
}

function RecCard({
  rec,
  onStatus,
}: {
  rec: Recommendation;
  onStatus: (status: RecommendationStatus) => void;
}) {
  const cls =
    rec.status === "applied" ? "rec-card rec-applied" : rec.status === "deferred" ? "rec-card rec-deferred" : "rec-card";
  return (
    <div className={cls}>
      <div className="rec-head">
        <span className={PRIORITY_CLASS[rec.priority]}>{PRIORITY_LABEL[rec.priority]}</span>
        <strong>{rec.block}</strong>
        <span className="muted">+{rec.effect} п.п. к ранку</span>
        {rec.status === "applied" && <span className="ok">исправлено</span>}
        {rec.status === "deferred" && <span className="badge">отложено</span>}
      </div>
      <p>{rec.text}</p>
      <div className="row rec-actions">
        {rec.status === "pending" ? (
          <>
            <button onClick={() => onStatus("applied")}>Применить</button>
            <button className="ghost" onClick={() => onStatus("deferred")}>
              Отложить
            </button>
          </>
        ) : (
          <button className="ghost" onClick={() => onStatus("pending")}>
            Вернуть в план
          </button>
        )}
      </div>
    </div>
  );
}
