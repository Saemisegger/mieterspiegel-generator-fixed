import { useMemo, useRef, useState } from "react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import "./App.css";

const THEMES = {
  clean: {
    name: "Clean",
    background: "#ffffff",
    text: "#111827",
    subtext: "#6b7280",
    line: "#e5e7eb",
    accent: "#111827",
    cardBorder: "#e5e7eb",
    logoBg: "transparent",
  },
  dark: {
    name: "Dark",
    background: "#020617",
    text: "#f8fafc",
    subtext: "#94a3b8",
    line: "#1e293b",
    accent: "#f8fafc",
    cardBorder: "#1e293b",
    logoBg: "transparent",
  },
  corporate: {
    name: "Corporate",
    background: "#f8fafc",
    text: "#0f172a",
    subtext: "#64748b",
    line: "#cbd5e1",
    accent: "#0369a1",
    cardBorder: "#dbeafe",
    logoBg: "transparent",
  },
};

const makeId = () => Math.random().toString(36).slice(2, 10);

const createTenant = () => ({
  id: makeId(),
  name: "",
  subtitle: "",
  logo: null,
  logoScale: 100,
});

const createFloor = (label = "") => ({
  id: makeId(),
  label,
  tenants: [createTenant()],
});

const starterProject = {
  title: "Mieterverzeichnis",
  buildingName: "Beispielhaus Zürich",
  theme: "dark",
  footerText: "",
  floors: [
    createFloor("3. OG"),
    createFloor("2. OG"),
    createFloor("1. OG"),
    createFloor("EG"),
  ],
};

starterProject.floors[0].tenants = [
  {
    id: makeId(),
    name: "Praxis am Park",
    subtitle: "Dr. Meier",
    logo: null,
    logoScale: 100,
  },
];

starterProject.floors[1].tenants = [
  {
    id: makeId(),
    name: "Müller Treuhand AG",
    subtitle: "Beratung & Verwaltung",
    logo: null,
    logoScale: 100,
  },
];

starterProject.floors[2].tenants = [
  {
    id: makeId(),
    name: "Kanzlei Keller",
    subtitle: "Recht & Notariat",
    logo: null,
    logoScale: 100,
  },
];

starterProject.floors[3].tenants = [
  {
    id: makeId(),
    name: "Empfang",
    subtitle: "Information",
    logo: null,
    logoScale: 100,
  },
];

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function download(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function Preview({ project }) {
  const theme = THEMES[project.theme];

  const visibleFloors = project.floors
    .map((floor) => ({
      ...floor,
      tenants: floor.tenants.filter(
        (tenant) => tenant.name || tenant.subtitle || tenant.logo
      ),
    }))
    .filter((floor) => floor.label || floor.tenants.length > 0);

  const totalEntries = visibleFloors.reduce(
    (sum, floor) => sum + Math.max(floor.tenants.length, 1),
    0
  );

  const useTwoColumns = visibleFloors.length >= 10 || totalEntries >= 16;
  const hasHeader = !!(project.title || project.buildingName);
  const hasFooter = !!project.footerText;
  const previewHeight = 640;

  let layout = {
    padding: 28,
    headerGap: 22,
    floorCol: 54,
    floorFont: 11,
    tenantFont: 15,
    subtitleFont: 11,
    tenantGap: 12,
    tenantInnerGap: 4,
    logoSize: 36,
    footerFont: 11,
    accentWidth: 42,
  };

  if (totalEntries <= 3) {
    layout = {
      padding: 34,
      headerGap: 28,
      floorCol: 58,
      floorFont: 13,
      tenantFont: 28,
      subtitleFont: 17,
      tenantGap: 18,
      tenantInnerGap: 6,
      logoSize: 58,
      footerFont: 13,
      accentWidth: 54,
    };
  } else if (totalEntries <= 5) {
    layout = {
      padding: 32,
      headerGap: 24,
      floorCol: 56,
      floorFont: 12,
      tenantFont: 23,
      subtitleFont: 15,
      tenantGap: 16,
      tenantInnerGap: 5,
      logoSize: 50,
      footerFont: 12,
      accentWidth: 50,
    };
  } else if (totalEntries <= 8) {
    layout = {
      padding: 28,
      headerGap: 22,
      floorCol: 54,
      floorFont: 11,
      tenantFont: 18,
      subtitleFont: 13,
      tenantGap: 14,
      tenantInnerGap: 4,
      logoSize: 42,
      footerFont: 12,
      accentWidth: 46,
    };
  } else if (totalEntries <= 12) {
    layout = {
      padding: 24,
      headerGap: 18,
      floorCol: 50,
      floorFont: 10,
      tenantFont: 15,
      subtitleFont: 11,
      tenantGap: 12,
      tenantInnerGap: 3,
      logoSize: 34,
      footerFont: 11,
      accentWidth: 42,
    };
  } else {
    layout = {
      padding: 18,
      headerGap: 14,
      floorCol: 46,
      floorFont: 9,
      tenantFont: 12,
      subtitleFont: 10,
      tenantGap: 10,
      tenantInnerGap: 2,
      logoSize: 28,
      footerFont: 10,
      accentWidth: 36,
    };
  }

  const headerHeight = hasHeader ? 70 + layout.headerGap : 0;
  const footerHeight = hasFooter ? 28 : 0;
  const availableHeight =
    previewHeight - layout.padding * 2 - headerHeight - footerHeight;

  const rowCount = useTwoColumns
    ? Math.ceil(visibleFloors.length / 2)
    : visibleFloors.length;

  const rowHeight =
    rowCount > 0
      ? Math.max(52, Math.min(110, availableHeight / rowCount))
      : 70;

  return (
    <div className="preview-wrap">
      <div
        id="pdf-capture"
        className="phone-preview"
        style={{
          background: theme.background,
          color: theme.text,
          borderColor: theme.cardBorder,
          padding: `${layout.padding}px`,
        }}
      >
        {hasHeader ? (
          <div style={{ marginBottom: layout.headerGap }}>
            <div
              className="preview-accent"
              style={{
                background: theme.accent,
                width: `${layout.accentWidth}px`,
              }}
            />

            {project.title ? (
              <h1 className="preview-title" style={{ color: theme.text }}>
                {project.title}
              </h1>
            ) : null}

            {project.buildingName ? (
              <div className="preview-building" style={{ color: theme.subtext }}>
                {project.buildingName}
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="preview-body">
          <div className={useTwoColumns ? "floors floors-two-columns" : "floors"}>
            {visibleFloors.map((floor) => (
              <div
                className="floor-row"
                key={floor.id}
                style={{
                  gridTemplateColumns: `${layout.floorCol}px 1fr`,
                  minHeight: `${rowHeight}px`,
                  paddingTop: `${Math.max(6, rowHeight * 0.08)}px`,
                  paddingBottom: `${Math.max(6, rowHeight * 0.08)}px`,
                }}
              >
                <div
                  className="floor-label"
                  style={{
                    color: theme.subtext,
                    fontSize: `${layout.floorFont}px`,
                  }}
                >
                  {floor.label}
                </div>

                <div className="floor-content">
                  {floor.tenants.map((tenant) => (
                    <div
                      className="tenant-row"
                      key={tenant.id}
                      style={{ gap: `${layout.tenantGap}px` }}
                    >
                      {tenant.logo ? (
                        <div
                          className="tenant-logo-box"
                          style={{
                            height: `${
                              layout.logoSize * ((tenant.logoScale || 100) / 100)
                            }px`,
                            width: `${
                              layout.logoSize *
                              3.2 *
                              ((tenant.logoScale || 100) / 100)
                            }px`,
                          }}
                        >
                          <img
                            src={tenant.logo}
                            alt="Logo"
                            className="tenant-logo"
                            style={{
                              background: theme.logoBg,
                            }}
                          />
                        </div>
                      ) : null}

                      <div
                        className="tenant-text-wrap"
                        style={{ gap: `${layout.tenantInnerGap}px` }}
                      >
                        {tenant.name ? (
                          <div
                            className="tenant-name"
                            style={{
                              color: theme.text,
                              fontSize: `${layout.tenantFont}px`,
                            }}
                          >
                            {tenant.name}
                          </div>
                        ) : null}

                        {tenant.subtitle ? (
                          <div
                            className="tenant-subtitle"
                            style={{
                              color: theme.subtext,
                              fontSize: `${layout.subtitleFont}px`,
                            }}
                          >
                            {tenant.subtitle}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  ))}

                  <div
                    className="floor-line"
                    style={{
                      background: theme.line,
                      marginTop: `${Math.max(8, rowHeight * 0.12)}px`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {hasFooter ? (
          <div
            className="preview-footer"
            style={{
              color: theme.subtext,
              fontSize: `${layout.footerFont}px`,
            }}
          >
            {project.footerText}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default function App() {
  const [project, setProject] = useState(starterProject);
  const loadInputRef = useRef(null);

  const themeOptions = useMemo(
    () =>
      Object.entries(THEMES).map(([key, value]) => ({
        key,
        name: value.name,
      })),
    []
  );

  const updateProject = (patch) => {
    setProject((prev) => ({ ...prev, ...patch }));
  };

  const updateFloor = (floorId, patch) => {
    setProject((prev) => ({
      ...prev,
      floors: prev.floors.map((floor) =>
        floor.id === floorId ? { ...floor, ...patch } : floor
      ),
    }));
  };

  const updateTenant = (floorId, tenantId, patch) => {
    setProject((prev) => ({
      ...prev,
      floors: prev.floors.map((floor) =>
        floor.id !== floorId
          ? floor
          : {
              ...floor,
              tenants: floor.tenants.map((tenant) =>
                tenant.id === tenantId ? { ...tenant, ...patch } : tenant
              ),
            }
      ),
    }));
  };

  const addFloor = () => {
    setProject((prev) => {
      let newLabel = "EG";

      if (prev.floors.length > 0) {
        const normalizedLabels = prev.floors.map((f) =>
          (f.label || "").trim().toUpperCase()
        );

        if (normalizedLabels.includes("EG")) {
          const ogNumbers = prev.floors
            .map((f) => {
              const match = (f.label || "").match(/(\d+)\s*\.\s*OG/i);
              return match ? parseInt(match[1], 10) : null;
            })
            .filter((n) => n !== null);

          if (ogNumbers.length > 0) {
            newLabel = `${Math.max(...ogNumbers) + 1}. OG`;
          } else {
            newLabel = "1. OG";
          }
        }
      }

      return {
        ...prev,
        floors: [createFloor(newLabel), ...prev.floors],
      };
    });
  };

  const removeFloor = (floorId) => {
    setProject((prev) => ({
      ...prev,
      floors: prev.floors.filter((floor) => floor.id !== floorId),
    }));
  };

  const moveFloor = (floorId, direction) => {
    setProject((prev) => {
      const idx = prev.floors.findIndex((f) => f.id === floorId);
      const next = [...prev.floors];
      const target = direction === "up" ? idx - 1 : idx + 1;

      if (idx < 0 || target < 0 || target >= next.length) return prev;

      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...prev, floors: next };
    });
  };

  const addTenant = (floorId) => {
    setProject((prev) => ({
      ...prev,
      floors: prev.floors.map((floor) =>
        floor.id === floorId
          ? { ...floor, tenants: [...floor.tenants, createTenant()] }
          : floor
      ),
    }));
  };

  const removeTenant = (floorId, tenantId) => {
    setProject((prev) => ({
      ...prev,
      floors: prev.floors.map((floor) =>
        floor.id === floorId
          ? {
              ...floor,
              tenants: floor.tenants.filter((tenant) => tenant.id !== tenantId),
            }
          : floor
      ),
    }));
  };

  const onLogoUpload = async (floorId, tenantId, file) => {
    if (!file) return;
    const dataUrl = await fileToDataUrl(file);
    updateTenant(floorId, tenantId, { logo: dataUrl });
  };

  const saveProject = () => {
    download(
      `${(project.buildingName || "mieterspiegel")
        .replace(/\s+/g, "-")
        .toLowerCase()}.json`,
      JSON.stringify(project, null, 2),
      "application/json"
    );
  };

  const loadProject = async (file) => {
    if (!file) return;
    const text = await file.text();
    const parsed = JSON.parse(text);
    setProject(parsed);
  };

  const exportPdf = async () => {
    const element = document.getElementById("pdf-capture");
    if (!element) return;

    const originalBorderRadius = element.style.borderRadius;
    const originalBoxShadow = element.style.boxShadow;
    const originalBorder = element.style.border;

    element.style.borderRadius = "0";
    element.style.boxShadow = "none";
    element.style.border = "none";

    const canvas = await html2canvas(element, {
      scale: 5,
      useCORS: true,
      backgroundColor: "#ffffff",
      logging: false,
    });

    element.style.borderRadius = originalBorderRadius;
    element.style.boxShadow = originalBoxShadow;
    element.style.border = originalBorder;

    const imgData = canvas.toDataURL("image/png");

    const pdfWidth = 1080;
    const pdfHeight = 1920;

    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "px",
      format: [pdfWidth, pdfHeight],
      compress: false,
    });

    pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight, undefined, "FAST");

    const fileName = `${(project.buildingName || "mieterspiegel")
      .replace(/\s+/g, "-")
      .toLowerCase()}.pdf`;

    pdf.save(fileName);
  };

  return (
    <div className="app-shell">
      <div className="layout">
        <div className="panel">
          <h1 className="editor-title">Mieterspiegel Generator – erste Version</h1>

          <div className="grid-two">
            <div className="field">
              <label>Titel</label>
              <input
                value={project.title}
                onChange={(e) => updateProject({ title: e.target.value })}
                placeholder="z. B. Mieterverzeichnis"
              />
            </div>

            <div className="field">
              <label>Objektname</label>
              <input
                value={project.buildingName}
                onChange={(e) => updateProject({ buildingName: e.target.value })}
                placeholder="z. B. Bahnhofstrasse 10"
              />
            </div>
          </div>

          <div className="grid-two">
            <div className="field">
              <label>Designvariante</label>
              <select
                value={project.theme}
                onChange={(e) => updateProject({ theme: e.target.value })}
              >
                {themeOptions.map((theme) => (
                  <option key={theme.key} value={theme.key}>
                    {theme.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Footer / Zusatztext</label>
              <input
                value={project.footerText}
                onChange={(e) => updateProject({ footerText: e.target.value })}
                placeholder="z. B. Willkommen"
              />
            </div>
          </div>

          <div className="section-header">
            <h2>Etagen & Parteien</h2>
            <button className="primary-btn" onClick={addFloor}>
              + Etage hinzufügen
            </button>
          </div>

          <div className="floor-editor-list">
            {project.floors.map((floor, floorIndex) => (
              <div className="floor-card" key={floor.id}>
                <div className="floor-card-top">
                  <div className="floor-label-edit">
                    <label>Etage</label>
                    <input
                      value={floor.label}
                      onChange={(e) =>
                        updateFloor(floor.id, { label: e.target.value })
                      }
                      placeholder="z. B. EG, 1. OG, Attika"
                    />
                  </div>

                  <div className="move-buttons">
                    <button
                      onClick={() => moveFloor(floor.id, "up")}
                      disabled={floorIndex === 0}
                    >
                      ↑
                    </button>
                    <button
                      onClick={() => moveFloor(floor.id, "down")}
                      disabled={floorIndex === project.floors.length - 1}
                    >
                      ↓
                    </button>
                    <button onClick={() => removeFloor(floor.id)}>🗑</button>
                  </div>
                </div>

                <div className="tenant-editor-list">
                  {floor.tenants.map((tenant) => (
                    <div className="tenant-card" key={tenant.id}>
                      <div className="grid-two grid-two-tenant">
                        <div className="field">
                          <label>Partei / Firma</label>
                          <input
                            value={tenant.name}
                            onChange={(e) =>
                              updateTenant(floor.id, tenant.id, {
                                name: e.target.value,
                              })
                            }
                            placeholder="z. B. Muster AG"
                          />
                        </div>

                        <div className="field">
                          <label>Unterzeile</label>
                          <input
                            value={tenant.subtitle}
                            onChange={(e) =>
                              updateTenant(floor.id, tenant.id, {
                                subtitle: e.target.value,
                              })
                            }
                            placeholder="z. B. Beratung / Praxis / Empfang"
                          />
                        </div>

                        <div className="field">
                          <label>Logo-Grösse (%)</label>
                          <input
                            type="number"
                            min="30"
                            max="300"
                            value={tenant.logoScale || 100}
                            onChange={(e) =>
                              updateTenant(floor.id, tenant.id, {
                                logoScale: Number(e.target.value) || 100,
                              })
                            }
                            placeholder="100"
                          />
                        </div>
                      </div>

                      <div className="tenant-actions">
                        <label className="upload-btn">
                          Logo hochladen
                          <input
                            type="file"
                            accept="image/*"
                            hidden
                            onChange={(e) =>
                              onLogoUpload(
                                floor.id,
                                tenant.id,
                                e.target.files?.[0]
                              )
                            }
                          />
                        </label>

                        <span className="logo-status">
                          {tenant.logo ? "Logo vorhanden" : "Kein Logo"}
                        </span>

                        {tenant.logo ? (
                          <button
                            className="ghost-btn"
                            onClick={() =>
                              updateTenant(floor.id, tenant.id, { logo: null })
                            }
                          >
                            Logo entfernen
                          </button>
                        ) : null}

                        <button
                          className="ghost-btn"
                          onClick={() => removeTenant(floor.id, tenant.id)}
                        >
                          Eintrag löschen
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  className="secondary-btn"
                  onClick={() => addTenant(floor.id)}
                >
                  + Partei hinzufügen
                </button>
              </div>
            ))}
          </div>

          <div className="toolbar">
            <button className="primary-btn" onClick={saveProject}>
              Projekt speichern
            </button>

            <button
              className="ghost-btn"
              onClick={() => loadInputRef.current?.click()}
            >
              Projekt laden
            </button>

            <button className="ghost-btn" onClick={exportPdf}>
              PDF erstellen
            </button>

            <input
              ref={loadInputRef}
              type="file"
              accept="application/json"
              hidden
              onChange={(e) => loadProject(e.target.files?.[0])}
            />
          </div>

          <div className="hint-box">
            Der PDF-Button erzeugt direkt ein PDF im Format 9:16 (1080 × 1920).
          </div>
        </div>

        <div className="panel">
          <h2 className="preview-heading">Live-Vorschau · 9:16</h2>
          <Preview project={project} />
        </div>
      </div>
    </div>
  );
}