import { useEffect, useRef, useState } from "react";

export type SimAgentRunState = "running" | "waiting" | "idle" | "failed";

export interface SimAgentState {
  id: string;
  state: SimAgentRunState;
  message: string;
  progress: number;
  durationSec: number;
  completedCount: number;
  lastUpdated: string;
}

export interface SimCampaignState {
  name: string;
  stage: string;
  assetProgress: number;
  publishProgress: number;
  lastUpdated: string;
}

export interface SimContentJob {
  id: string;
  label: string;
  platform: string;
  contentType: string;
  stageIndex: number;
  progress: number;
}

export const CONTENT_STAGES = [
  "Analyzing prompt",
  "Researching topic",
  "Generating content",
  "Optimizing writing",
  "Performing quality checks",
  "Ready for approval",
] as const;

const AGENT_MESSAGES: Record<string, string[]> = {
  complaints: [
    "Scanning incoming complaints...",
    "Analyzing customer feedback...",
    "Categorizing complaints...",
    "Preparing complaint summaries...",
  ],
  posting: [
    "Analyzing content requirements...",
    "Researching trending topics...",
    "Generating LinkedIn content...",
    "Optimizing generated content...",
    "Performing quality checks...",
  ],
  funnel: [
    "Analyzing conversion funnel...",
    "Evaluating lead quality...",
    "Reviewing funnel performance...",
    "Waiting for new leads...",
  ],
  audience_research: [
    "Scanning audience segments...",
    "Identifying customer interests...",
    "Analyzing demographic patterns...",
    "Generating audience insights...",
  ],
};

const CAMPAIGN_STAGES = [
  "Campaign initialized",
  "Marketing brief analyzed",
  "Social media assets generated",
  "LinkedIn content prepared",
  "Email campaign drafted",
  "Campaign awaiting approval",
  "Publishing scheduled",
];

const AUDIENCE_MESSAGES = [
  "Scanning audience segments...",
  "Analyzing customer interests...",
  "Detecting demographic patterns...",
  "Identifying audience trends...",
  "Building customer personas...",
  "Generating audience insights...",
];

const TYPING_SAMPLE =
  "AI is transforming marketing ops by automating repetitive workflows and elevating audience engagement...";

function nowStamp(): string {
  return new Date().toLocaleTimeString([], { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export function useLiveSimulations() {
  const tickRef = useRef(0);
  const reducedMotion =
    typeof window !== "undefined" &&
    (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);

  const [agentSim, setAgentSim] = useState<Record<string, SimAgentState>>(() => ({
    complaints: {
      id: "complaints",
      state: "waiting",
      message: AGENT_MESSAGES.complaints[0],
      progress: 42,
      durationSec: 1.4,
      completedCount: 4,
      lastUpdated: nowStamp(),
    },
    posting: {
      id: "posting",
      state: "running",
      message: AGENT_MESSAGES.posting[2],
      progress: 68,
      durationSec: 2.1,
      completedCount: 7,
      lastUpdated: nowStamp(),
    },
    funnel: {
      id: "funnel",
      state: "idle",
      message: AGENT_MESSAGES.funnel[3],
      progress: 100,
      durationSec: 0.9,
      completedCount: 3,
      lastUpdated: nowStamp(),
    },
    audience_research: {
      id: "audience_research",
      state: "running",
      message: AGENT_MESSAGES.audience_research[0],
      progress: 54,
      durationSec: 1.8,
      completedCount: 5,
      lastUpdated: nowStamp(),
    },
  }));

  const [campaignSim, setCampaignSim] = useState<SimCampaignState[]>([
    { name: "Q3 Product Launch", stage: CAMPAIGN_STAGES[3], assetProgress: 78, publishProgress: 40, lastUpdated: nowStamp() },
    { name: "SaaS Nurture Drip", stage: CAMPAIGN_STAGES[5], assetProgress: 92, publishProgress: 65, lastUpdated: nowStamp() },
  ]);

  const [contentJobs, setContentJobs] = useState<SimContentJob[]>([
    { id: "j1", label: "LinkedIn Post Generation", platform: "LINKEDIN", contentType: "Post", stageIndex: 2, progress: 55 },
    { id: "j2", label: "Instagram Caption Generation", platform: "INSTAGRAM", contentType: "Caption", stageIndex: 4, progress: 84 },
    { id: "j3", label: "Marketing Email Generation", platform: "EMAIL", contentType: "Campaign", stageIndex: 1, progress: 30 },
    { id: "j4", label: "Campaign Copy Generation", platform: "X / BLOG", contentType: "Copy", stageIndex: 5, progress: 100 },
  ]);

  const [typedText, setTypedText] = useState(reducedMotion ? TYPING_SAMPLE : "");
  const [audienceMsgIdx, setAudienceMsgIdx] = useState(0);
  const [segmentBars, setSegmentBars] = useState([
    { label: "Marketing Professionals", pct: 78 },
    { label: "Business Owners", pct: 64 },
    { label: "AI Enthusiasts", pct: 86 },
  ]);

  // Main simulation tick (updates agents, campaigns, content queue, audience research)
  useEffect(() => {
    if (reducedMotion) return;
    const interval = window.setInterval(() => {
      tickRef.current += 1;
      const t = tickRef.current;
      const stamp = nowStamp();

      setAgentSim((prev) => {
        const next: Record<string, SimAgentState> = { ...prev };
        const statesOrder: SimAgentRunState[] = ["running", "waiting", "idle", "running"];
        (["complaints", "posting", "funnel", "audience_research"] as const).forEach((id, idx) => {
          const cur = prev[id];
          const msgs = AGENT_MESSAGES[id];
          const nextProg = cur.progress >= 100 ? 18 : Math.min(100, cur.progress + 14 + idx * 3);
          const completedInc = cur.progress >= 100 ? 1 : 0;
          const nextState =
            nextProg === 100 ? "idle" : statesOrder[(t + idx) % statesOrder.length];
          next[id] = {
            ...cur,
            state: nextState,
            message: msgs[(t + idx) % msgs.length],
            progress: nextProg,
            durationSec: Number((0.8 + ((t + idx) % 5) * 0.4).toFixed(1)),
            completedCount: cur.completedCount + completedInc,
            lastUpdated: stamp,
          };
        });
        return next;
      });

      setCampaignSim((prev) =>
        prev.map((c, idx) => {
          const nextAsset = c.assetProgress >= 100 ? 25 : Math.min(100, c.assetProgress + 9 + idx * 4);
          const nextPub = c.publishProgress >= 100 ? 15 : Math.min(100, c.publishProgress + 7);
          return {
            ...c,
            stage: CAMPAIGN_STAGES[(t + idx * 2) % CAMPAIGN_STAGES.length],
            assetProgress: nextAsset,
            publishProgress: nextPub,
            lastUpdated: stamp,
          };
        }),
      );

      setContentJobs((prev) =>
        prev.map((job, idx) => {
          const nextStage = (job.stageIndex + (t % 2 === idx % 2 ? 1 : 0)) % CONTENT_STAGES.length;
          const nextProg = Math.round(((nextStage + 1) / CONTENT_STAGES.length) * 100);
          return { ...job, stageIndex: nextStage, progress: nextProg };
        }),
      );

      setAudienceMsgIdx((prev) => (prev + 1) % AUDIENCE_MESSAGES.length);
      setSegmentBars([
        { label: "Marketing Professionals", pct: 72 + ((t * 3) % 20) },
        { label: "Business Owners", pct: 58 + ((t * 5) % 22) },
        { label: "AI Enthusiasts", pct: 80 + ((t * 2) % 16) },
      ]);
    }, 2400);

    return () => window.clearInterval(interval);
  }, [reducedMotion]);

  // Terminal typing effect for Content Generation panel
  useEffect(() => {
    if (reducedMotion) return;
    let charIdx = 0;
    const timer = window.setInterval(() => {
      charIdx = (charIdx + 2) % (TYPING_SAMPLE.length + 12);
      setTypedText(TYPING_SAMPLE.slice(0, Math.min(charIdx, TYPING_SAMPLE.length)));
    }, 75);
    return () => window.clearInterval(timer);
  }, [reducedMotion]);

  return {
    agentSim,
    campaignSim,
    contentJobs,
    typedText,
    audienceMessage: AUDIENCE_MESSAGES[audienceMsgIdx],
    segmentBars,
  };
}
