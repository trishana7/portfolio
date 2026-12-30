import { skillGroups } from "@/content/skills";

export function Skills() {
  return (
    <div className="grid gap-x-10 gap-y-14 lg:grid-cols-3">
      {skillGroups.map((group) => (
        <section key={group.title} className="reveal">
          <h3 className="border-b-2 border-accent pb-3 text-2xl">{group.title}</h3>
          <dl className="divide-y divide-line">
            {group.skills.map((skill) => (
              <div key={skill.name} className="py-4">
                <dt className="text-lg font-semibold">{skill.name}</dt>
                <dd className="text-muted">{skill.note}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
