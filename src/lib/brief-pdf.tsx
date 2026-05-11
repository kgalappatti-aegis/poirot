import React from "react";
import { Document, Page, Text, View, StyleSheet, Link } from "@react-pdf/renderer";
import { BriefData, FocusAreaId, Finding, SectorInsight, Severity, SectorGap } from "./types";
import { focusLabel } from "./focus-presets";

const severityOrder: Record<Severity, number> = { high: 0, medium: 1, low: 2 };

const colors = {
  text: "#171717",
  muted: "#525252",
  border: "#e5e5e5",
  bg: "#fafafa",
  sevHighBg: "#fee2e2",
  sevHighFg: "#991b1b",
  sevMedBg: "#fef3c7",
  sevMedFg: "#92400e",
  sevLowBg: "#f5f5f5",
  sevLowFg: "#404040",
  gapBehindBg: "#fee2e2",
  gapBehindFg: "#991b1b",
  gapAheadBg: "#dcfce7",
  gapAheadFg: "#166534",
  gapParityBg: "#e5e5e5",
  gapParityFg: "#404040",
  link: "#404040",
};

const sevStyle = (s: Severity) => {
  if (s === "high") return { bg: colors.sevHighBg, fg: colors.sevHighFg };
  if (s === "medium") return { bg: colors.sevMedBg, fg: colors.sevMedFg };
  return { bg: colors.sevLowBg, fg: colors.sevLowFg };
};

const gapStyle = (g: SectorGap) => {
  if (g === "behind") return { bg: colors.gapBehindBg, fg: colors.gapBehindFg };
  if (g === "ahead") return { bg: colors.gapAheadBg, fg: colors.gapAheadFg };
  return { bg: colors.gapParityBg, fg: colors.gapParityFg };
};

const s = StyleSheet.create({
  page: { padding: 40, fontFamily: "Helvetica", fontSize: 10, color: colors.text, lineHeight: 1.4 },
  h1: { fontSize: 18, fontFamily: "Helvetica-Bold", marginBottom: 4 },
  meta: { fontSize: 9, color: colors.muted, marginBottom: 16 },
  sectionLabel: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: colors.muted,
    textTransform: "uppercase",
    letterSpacing: 1.2,
    marginTop: 16,
    marginBottom: 8,
  },
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 4,
    padding: 10,
    marginBottom: 6,
  },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },
  cardTitle: { fontSize: 10, fontFamily: "Helvetica-Bold", flex: 1, paddingRight: 8 },
  badgesRow: { flexDirection: "row", gap: 4 },
  badge: {
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 2,
    textTransform: "uppercase",
  },
  body: { fontSize: 10, color: colors.text, marginTop: 2 },
  bodyMuted: { fontSize: 9, color: colors.muted, marginTop: 4 },
  link: { fontSize: 8, color: colors.link, textDecoration: "underline", marginTop: 4 },
  snapshotGrid: { flexDirection: "row", gap: 16, marginTop: 8 },
  snapshotCell: { flex: 1 },
  snapshotKey: { fontSize: 8, color: colors.muted, textTransform: "uppercase", letterSpacing: 1 },
  snapshotVal: { fontSize: 10, marginTop: 2 },
  peerChip: {
    fontSize: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    marginRight: 4,
    marginBottom: 4,
  },
  peerRow: { flexDirection: "row", flexWrap: "wrap", marginTop: 6 },
  bullet: { flexDirection: "row", marginBottom: 2 },
  bulletDot: { width: 10 },
  groupHeading: { fontSize: 10, fontFamily: "Helvetica-Bold", marginTop: 8, marginBottom: 4 },
  talkingPoint: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 4,
    padding: 10,
    marginBottom: 6,
  },
  talkingNum: { fontFamily: "Helvetica-Bold", color: colors.muted, width: 18 },
  talkingBody: { flex: 1 },
  personaTag: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: "#ffffff",
    backgroundColor: colors.text,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    alignSelf: "flex-start",
    marginBottom: 6,
  },
});

function Badge({ label, bg, fg }: { label: string; bg: string; fg: string }) {
  return <Text style={[s.badge, { backgroundColor: bg, color: fg }]}>{label}</Text>;
}

function splitSources(raw?: string | null): string[] {
  if (!raw) return [];
  return raw
    .split(/\s*(?:;|\||,(?=\s*https?:))\s*/)
    .map((x) => x.trim())
    .filter((x) => /^https?:\/\//.test(x));
}

function FindingCard({ f }: { f: Finding }) {
  const sev = sevStyle(f.severity);
  const sources = splitSources(f.source);
  return (
    <View style={s.card} wrap={false}>
      <View style={s.cardHeader}>
        <Text style={s.cardTitle}>{f.title}</Text>
        <Badge label={f.severity} bg={sev.bg} fg={sev.fg} />
      </View>
      <Text style={s.body}>{f.evidence}</Text>
      {sources.map((src, i) => (
        <Link key={i} src={src} style={s.link}>
          {src}
        </Link>
      ))}
    </View>
  );
}

function SectorCard({ insight, companyName }: { insight: SectorInsight; companyName: string }) {
  const sev = sevStyle(insight.severity);
  const gap = gapStyle(insight.gap);
  return (
    <View style={s.card} wrap={false}>
      <View style={s.cardHeader}>
        <Text style={s.cardTitle}>{insight.pattern}</Text>
        <View style={s.badgesRow}>
          <Badge label={insight.gap} bg={gap.bg} fg={gap.fg} />
          <Badge label={insight.severity} bg={sev.bg} fg={sev.fg} />
        </View>
      </View>
      <Text style={s.bodyMuted}>Peers: {insight.peersExhibiting.join(", ")}</Text>
      <Text style={s.body}>
        <Text style={{ fontFamily: "Helvetica-Bold" }}>{companyName}: </Text>
        {insight.targetStance}
      </Text>
      <Text style={[s.body, { marginTop: 4 }]}>{insight.evidence}</Text>
      {insight.sources.map((src, i) => (
        <Link key={i} src={src} style={s.link}>
          {src}
        </Link>
      ))}
    </View>
  );
}

export function BriefDocument({
  companyName,
  companyUrl,
  data,
  createdAt,
  connectorsUsed,
}: {
  companyName: string;
  companyUrl: string;
  data: BriefData;
  createdAt: Date;
  connectorsUsed: string[];
}) {
  const findingsByFocus = new Map<string, Finding[]>();
  for (const f of data.findings) {
    const key = String(f.focusAreaId);
    if (!findingsByFocus.has(key)) findingsByFocus.set(key, []);
    findingsByFocus.get(key)!.push(f);
  }
  for (const arr of findingsByFocus.values()) {
    arr.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);
  }

  const insightsByFocus = new Map<string, SectorInsight[]>();
  for (const ins of data.sectorInsights ?? []) {
    const key = String(ins.focusAreaId);
    if (!insightsByFocus.has(key)) insightsByFocus.set(key, []);
    insightsByFocus.get(key)!.push(ins);
  }
  for (const arr of insightsByFocus.values()) {
    arr.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);
  }

  const peers = data.snapshot.peers ?? [];

  return (
    <Document title={`${companyName} demo brief`}>
      <Page size="A4" style={s.page}>
        <Text style={s.h1}>{companyName}</Text>
        {data.persona ? (
          <Text style={s.personaTag}>For: {data.persona.label}</Text>
        ) : null}
        <Text style={s.meta}>
          {companyUrl} · Generated {createdAt.toISOString().replace("T", " ").slice(0, 16)} UTC
          {connectorsUsed.length ? ` · Connectors: ${connectorsUsed.join(", ")}` : ""}
        </Text>

        {data.personaContext ? (
          <>
            <Text style={s.sectionLabel}>
              Persona context{data.persona ? ` — ${data.persona.label}` : ""}
            </Text>
            <View style={s.card}>
              <Text style={s.body}>{data.personaContext}</Text>
            </View>
          </>
        ) : null}

        <Text style={s.sectionLabel}>Snapshot</Text>
        <View style={s.card}>
          <Text style={s.body}>{data.snapshot.oneLiner}</Text>
          <View style={s.snapshotGrid}>
            <View style={s.snapshotCell}>
              <Text style={s.snapshotKey}>Industry</Text>
              <Text style={s.snapshotVal}>{data.snapshot.industry || "—"}</Text>
            </View>
            <View style={s.snapshotCell}>
              <Text style={s.snapshotKey}>Size</Text>
              <Text style={s.snapshotVal}>{data.snapshot.sizeEstimate || "—"}</Text>
            </View>
            <View style={s.snapshotCell}>
              <Text style={s.snapshotKey}>Headquarters</Text>
              <Text style={s.snapshotVal}>{data.snapshot.headquarters || "—"}</Text>
            </View>
          </View>
          {peers.length > 0 ? (
            <View>
              <Text style={[s.snapshotKey, { marginTop: 8 }]}>Peers compared</Text>
              <View style={s.peerRow}>
                {peers.map((p) => (
                  <Text key={p} style={s.peerChip}>
                    {p}
                  </Text>
                ))}
              </View>
            </View>
          ) : null}
          {data.snapshot.notable.length > 0 ? (
            <View style={{ marginTop: 8 }}>
              {data.snapshot.notable.map((n, i) => (
                <View key={i} style={s.bullet}>
                  <Text style={s.bulletDot}>•</Text>
                  <Text style={{ flex: 1 }}>{n}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>

        <Text style={s.sectionLabel}>Findings</Text>
        {[...findingsByFocus.entries()].map(([focusAreaId, list]) => (
          <View key={focusAreaId}>
            <Text style={s.groupHeading}>{focusLabel(focusAreaId as FocusAreaId)}</Text>
            {list.map((f, i) => (
              <FindingCard key={i} f={f} />
            ))}
          </View>
        ))}

        {insightsByFocus.size > 0 ? (
          <>
            <Text style={s.sectionLabel}>Sector patterns</Text>
            {[...insightsByFocus.entries()].map(([focusAreaId, list]) => (
              <View key={focusAreaId}>
                <Text style={s.groupHeading}>{focusLabel(focusAreaId as FocusAreaId)}</Text>
                {list.map((ins, i) => (
                  <SectorCard key={i} insight={ins} companyName={companyName} />
                ))}
              </View>
            ))}
          </>
        ) : null}

        <Text style={s.sectionLabel}>Demo talking points</Text>
        {data.talkingPoints.map((p, i) => (
          <View key={i} style={s.talkingPoint} wrap={false}>
            <Text style={s.talkingNum}>{i + 1}.</Text>
            <Text style={s.talkingBody}>{p}</Text>
          </View>
        ))}

        {data.suggestedQuestions && data.suggestedQuestions.length > 0 ? (
          <>
            <Text style={s.sectionLabel}>
              Questions to ask{data.persona ? ` ${data.persona.label}` : ""}
            </Text>
            {data.suggestedQuestions.map((q, i) => (
              <View key={i} style={s.talkingPoint} wrap={false}>
                <Text style={s.talkingNum}>Q{i + 1}.</Text>
                <Text style={s.talkingBody}>{q}</Text>
              </View>
            ))}
          </>
        ) : null}

        {data.likelyObjections && data.likelyObjections.length > 0 ? (
          <>
            <Text style={s.sectionLabel}>Likely objections + handling</Text>
            {data.likelyObjections.map((o, i) => (
              <View key={i} style={s.card} wrap={false}>
                <Text style={s.cardTitle}>{o.objection}</Text>
                <Text style={[s.body, { marginTop: 4 }]}>
                  <Text style={{ fontFamily: "Helvetica-Bold", color: colors.muted }}>Handling: </Text>
                  {o.handling}
                </Text>
              </View>
            ))}
          </>
        ) : null}
      </Page>
    </Document>
  );
}
