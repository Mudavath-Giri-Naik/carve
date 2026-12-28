import { useState, useRef } from "react";
import {
  Camera,
  Mail,
  MapPin,
  IdCard,
  UserRound,
  ShieldCheck,
  BriefcaseBusiness,
  Users,
  LockKeyhole,
  Pencil,
  ArrowUpRight,
  FileText,
  Download,
  GraduationCap,
  Trash2,
} from "lucide-react";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";
import { CopyButton } from "@/components/animate-ui/components/buttons/copy";
import { Edit, useWork, newEntry, type Values } from "@/components/shared/work";
import { permitted } from "@/domain/ops";
import { useHome } from "./shared";
import { WorkTabs } from "./work-ui";
import "./my-info.css";

function Details({ values }: { values: Values }) {
  return (
    <dl>
      {Object.entries(values).map(([field, value]) => (
        <div key={field}>
          <dt>{field}</dt>
          <dd>{value || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
function mask(value: string) {
  const digits = value.replace(/\D/g, "");
  if (!digits || value.includes("•")) return value;
  return (
    (digits.startsWith("91") && digits.length === 12 ? "+91 " : "") +
    "••••• " +
    digits.slice(-5)
  );
}
function initials(value: string) {
  return value
    .split(/\s+/)
    .slice(0, 2)
    .map((x) => x[0])
    .join("");
}
export function MyInfo() {
  const { p, db, save, today } = useWork(),
    { s, update, show } = useHome();
  const [tab, set] = useState("Overview");
  const upload = useRef<HTMLInputElement>(null);
  const demo = p.id === "C1001",
    info = s.info ?? {},
    canEdit = permitted(db, "Employee", "profile", "Edit");
  const manager = db.people.find((x) => x.id === p.boss);
  const name = demo ? "Giri Naik Mude" : p.name,
    email = demo ? "giri.naik@example.com" : p.email,
    job = demo ? "Consultant" : p.job,
    dept = demo ? "Technology" : p.dept,
    location = demo ? "Hyderabad" : p.city,
    boss = demo ? "Priya Shah" : manager?.name || "Unassigned",
    id = demo ? "S1884" : p.id;
  const joined = demo
    ? "8 Dec 2025"
    : p.joined
      ? format(parseISO(p.joined), "d MMM yyyy")
      : "—";
  const contact = {
    "Preferred name": info["Preferred name"] || name.split(" ")[0],
    Mobile: info.Mobile || (demo ? "+91 ••••• 48210" : "+91 •••• 2020"),
    "Personal email":
      info["Personal email"] || (demo ? "giri@example.com" : p.email),
    City: info.City || location,
  };
  const emergency = {
    Name: info.Name || (demo ? "Ravi Mude" : "Not provided"),
    Relationship: info.Relationship || (demo ? "Brother" : "Not provided"),
    Phone: info.Phone || (demo ? "+91 ••••• 30214" : "+91 •••• 5210"),
  };
  const experience = {
    Skills:
      info.Skills ||
      (demo
        ? "React, TypeScript, Node.js, API design"
        : p.skills || "Not provided"),
    Experience: info.Experience || "5 years",
    Summary:
      info.Summary ||
      "Led release planning and coordinated cross-team reviews.",
  };
  const employment = {
    Department: dept,
    Designation: job,
    "Employment type": p.freelance ? "Freelance" : "Full-time",
    Joined: joined,
    "Work location": location,
    "Time zone": "Asia/Kolkata",
  };
  const docs = [
    {
      title: "Sample CV",
      body: [
        name,
        job,
        email,
        experience.Skills,
        experience.Experience,
        experience.Summary,
      ],
    },
    {
      title: "Employment summary",
      body: [
        name,
        id,
        ...Object.entries(employment).map(
          ([label, value]) => label + " — " + value,
        ),
        "Reporting manager — " + boss,
      ],
    },
  ];
  function editor(title: string, values: Values, primary = false) {
    if (!canEdit) return null;
    return (
      <Edit
        title={title}
        trigger={
          <>
            <Pencil />
            {primary ? "Edit profile" : "Edit"}
          </>
        }
        initial={values}
        fields={Object.fromEntries(
          Object.keys(values).map((k) => [
            k,
            k === "Personal email"
              ? "email"
              : ["Phone", "Mobile"].includes(k)
                ? "tel"
                : "text",
          ]),
        )}
        submit={async (v) => {
          const patch: Values = {};
          for (const key of Object.keys(values)) {
            const value = v[key].trim();
            if (
              value.length >
              (key === "Summary" ? 300 : key === "Skills" ? 180 : 70)
            )
              throw Error("Shorten " + key.toLowerCase() + ".");
            if (
              ["Mobile", "Phone"].includes(key) &&
              value !== values[key] &&
              (!/^\+?[\d ()-]+$/.test(value) ||
                !/^\d{7,15}$/.test(value.replace(/\D/g, "")))
            )
              throw Error("Enter a valid " + key.toLowerCase() + " number.");
            patch[key] = value;
          }
          update({ info: { ...info, ...patch } });
          toast.success("Profile updated");
          return true;
        }}
      />
    );
  }
  async function photo(file?: File) {
    if (!file) return;
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size > 5000000
    ) {
      toast.error("Choose a JPG, PNG or WebP under 5 MB.");
      return;
    }
    try {
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 256;
      const size = Math.min(bitmap.width, bitmap.height);
      canvas
        .getContext("2d")!
        .drawImage(
          bitmap,
          (bitmap.width - size) / 2,
          (bitmap.height - size) / 2,
          size,
          size,
          0,
          0,
          256,
          256,
        );
      bitmap.close();
      update({
        info: { ...info, photo: canvas.toDataURL("image/jpeg", 0.87) },
      });
    } catch {
      toast.error("Unable to read this photo. Choose another image.");
    }
  }
  return (
    <div className="employee-work my-info">
      <div className="work-heading">
        <h1>My Info</h1>
        {editor("Edit profile", { ...contact, ...emergency }, true)}
      </div>
      <section className="info-hero">
        <svg
          className="info-waves"
          viewBox="0 0 500 200"
          preserveAspectRatio="none"
          aria-hidden
        >
          {Array.from({ length: 14 }, (_, i) => (
            <path
              key={i}
              transform={"translate(" + i * 11 + " " + i * 14 + ")"}
              d="M-60 187 C40 82 105 211 175 83 S316 120 391 -20 S505 6 565 -130"
            />
          ))}
        </svg>
        <div
          className="info-avatar"
          style={
            info.photo
              ? { backgroundImage: "url(" + info.photo + ")" }
              : undefined
          }
        >
          {!info.photo && initials(name)}
          {canEdit && (
            <>
              <input
                ref={upload}
                hidden
                type="file"
                accept="image/png,image/jpeg,image/webp"
                aria-label="Profile photo"
                onChange={(e) => {
                  void photo(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              <button
                aria-label="Change profile photo"
                onClick={() => upload.current?.click()}
              >
                <Camera />
              </button>
              {info.photo && (
                <button
                  aria-label="Remove profile photo"
                  onClick={() => update({ info: { ...info, photo: "" } })}
                >
                  <Trash2 />
                </button>
              )}
            </>
          )}
        </div>
        <div className="info-name">
          <div>
            <h2>{name}</h2>
            <span data-active={p.active}>
              {p.active ? "Active" : "Inactive"}
            </span>
          </div>
          <p>
            {job}　·　{dept}
          </p>
          <div>
            <Mail />
            {email}
            <CopyButton
              content={email}
              aria-label="Copy email"
              variant="ghost"
              size="sm"
            />
          </div>
        </div>
        <div className="info-location">
          <div>
            <IdCard />
            <span>
              Employee ID<strong>{id}</strong>
            </span>
          </div>
          <div>
            <MapPin />
            {location}, India
          </div>
        </div>
      </section>
      <WorkTabs
        items={{ Overview: null, "Skills & experience": null, Documents: null }}
        value={tab}
        set={set}
      />
      <div className="info-panels" key={tab}>
        {tab === "Overview" ? (
          <>
            <section>
              <div className="info-title">
                <UserRound />
                <h2>Contact details</h2>
                {editor("Edit contact details", contact)}
              </div>
              <Details values={{ ...contact, Mobile: mask(contact.Mobile) }} />
              <div className="info-title">
                <ShieldCheck />
                <h2>Emergency contact</h2>
                {editor("Edit emergency contact", emergency)}
              </div>
              <Details
                values={{ ...emergency, Phone: mask(emergency.Phone) }}
              />
            </section>
            <section>
              <div className="info-title">
                <BriefcaseBusiness />
                <h2>Employment details</h2>
                <small>
                  <LockKeyhole /> Read only
                </small>
              </div>
              <Details values={employment} />
              <div className="info-title manager">
                <Users />
                <h2>Reporting manager</h2>
              </div>
              <div className="manager-name">
                <span className="gn">{initials(boss)}</span>
                {boss}
                {(demo || manager) && (
                  <small>·　{demo ? "Team Lead" : manager?.job}</small>
                )}
              </div>
              {permitted(db, "Employee", "profile", "Create") && (
                <div className="info-correction">
                  <Edit
                    title={"Request a work location correction for " + p.name}
                    fields={{ City: "text", Reason: "text" }}
                    trigger={
                      <>
                        Request correction
                        <ArrowUpRight />
                      </>
                    }
                    initial={{ City: p.city }}
                    submit={async (v) =>
                      save((d) => {
                        d.requests.unshift(
                          newEntry(p, today, v.Reason, {
                            category: "Correction",
                            notes: v.City.trim(),
                            status: "Pending",
                          }),
                        );
                      }, "Correction sent to HR")
                    }
                  />
                </div>
              )}
            </section>
          </>
        ) : tab === "Skills & experience" ? (
          <>
            <section>
              <div className="info-title">
                <GraduationCap />
                <h2>Skills</h2>
                {editor("Edit skills", { Skills: experience.Skills })}
              </div>
              <div className="info-skills">
                {experience.Skills.split(",").map((x, i) => (
                  <span key={i}>{x.trim()}</span>
                ))}
              </div>
            </section>
            <section>
              <div className="info-title">
                <BriefcaseBusiness />
                <h2>Experience</h2>
                {editor("Edit experience", {
                  Experience: experience.Experience,
                  Summary: experience.Summary,
                })}
              </div>
              <Details
                values={{
                  Role: job,
                  Experience: experience.Experience,
                  Summary: experience.Summary,
                }}
              />
            </section>
          </>
        ) : (
          docs.map((doc) => {
            const text = ["CARVE · Demo document", doc.title, ...doc.body].join(
              "\n\n",
            );
            return (
              <section key={doc.title}>
                <div className="info-title">
                  <FileText />
                  <h2>{doc.title}</h2>
                </div>
                <p>Demo document · TXT</p>
                <div className="info-doc">
                  <button
                    onClick={() =>
                      show(
                        doc.title,
                        <div className="whitespace-pre-wrap wrap-anywhere">
                          {text}
                        </div>,
                      )
                    }
                  >
                    Preview
                  </button>
                  <a
                    href={
                      "data:text/plain;charset=utf-8," +
                      encodeURIComponent(text)
                    }
                    download={doc.title + ".txt"}
                  >
                    <Download /> Download
                  </a>
                </div>
              </section>
            );
          })
        )}
      </div>
    </div>
  );
}
