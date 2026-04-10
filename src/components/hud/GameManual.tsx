"use client";

import { useState, useEffect } from "react";
import { useCityStore } from "@/lib/store";
import { AGE_DEFINITIONS } from "@/lib/game-engine";
import { ACHIEVEMENTS } from "@/lib/achievements";

type ManualTab = "overview" | "xp" | "ages" | "territory" | "population" | "buildings" | "achievements" | "controls";

const TABS: { id: ManualTab; label: string; icon: string }[] = [
  { id: "overview", label: "Overview", icon: "🏰" },
  { id: "xp", label: "XP & Levels", icon: "⭐" },
  { id: "ages", label: "Ages", icon: "📜" },
  { id: "territory", label: "Territory", icon: "🗺️" },
  { id: "population", label: "Population", icon: "👥" },
  { id: "buildings", label: "Buildings", icon: "🏗️" },
  { id: "achievements", label: "Achievements", icon: "🏆" },
  { id: "controls", label: "Controls", icon: "🎮" },
];

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-amber-300 text-base font-bold mb-3 tracking-wider">{children}</h2>;
}

function Formula({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-black/40 border border-amber-500/20 rounded-md px-3 py-2 font-mono text-xs text-amber-200/80 my-2">
      {children}
    </div>
  );
}

function TableHeader({ children }: { children: React.ReactNode }) {
  return <th className="text-left text-amber-300/80 text-[10px] tracking-wider px-2 py-1.5 border-b border-amber-500/20">{children}</th>;
}

function TableCell({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-2 py-1.5 text-xs border-b border-white/10 ${className}`}>{children}</td>;
}

function OverviewTab() {
  return (
    <div>
      <SectionTitle>🏰 Dev Village - Civilization Builder</SectionTitle>
      <p className="text-white/80 text-xs leading-relaxed mb-4">
        Dev Village transforms your Git repository into a living civilization. Every commit, merge, and file
        creation contributes to building your empire. Watch as contributors&apos; villages grow from Stone Age
        settlements into Modern metropolises.
      </p>

      <h3 className="text-amber-300/80 text-sm font-bold mb-2">How It Works</h3>
      <div className="space-y-2 text-xs text-white/80 leading-relaxed">
        <p><span className="text-amber-300">Commits</span> earn XP and expand your territory on the hex grid.</p>
        <p><span className="text-amber-300">XP thresholds</span> advance your civilization through 6 historical ages.</p>
        <p><span className="text-amber-300">Territory</span> grows as a hex grid — more commits = more land claimed.</p>
        <p><span className="text-amber-300">Population</span> scales with XP — workers are assigned based on your file types.</p>
        <p><span className="text-amber-300">Buildings</span> represent files in your codebase — their style reflects the file type.</p>
        <p><span className="text-amber-300">Achievements</span> unlock as you hit milestones in commits, streaks, and territory.</p>
      </div>

      <h3 className="text-amber-300/80 text-sm font-bold mt-4 mb-2">Leaderboard</h3>
      <p className="text-white/80 text-xs leading-relaxed mb-2">
        Each contributor on the leaderboard shows two progress bars:
      </p>
      <div className="space-y-1.5 text-xs text-white/80 leading-relaxed mb-4">
        <p><span className="text-amber-300">Top bar</span> (colored) — commit count relative to the top contributor.</p>
        <p><span className="text-amber-300">Bottom bar</span> (gold) — XP progress toward the next level.</p>
      </div>

      <h3 className="text-amber-300/80 text-sm font-bold mt-4 mb-2">Real-Time Updates</h3>
      <p className="text-white/80 text-xs leading-relaxed">
        The visualization updates live via Server-Sent Events. When a new commit is pushed,
        buildings appear, territory expands, and workers begin constructing — all in real time.
      </p>
    </div>
  );
}

function XpTab() {
  return (
    <div>
      <SectionTitle>⭐ XP & Level System</SectionTitle>

      <h3 className="text-amber-300/80 text-sm font-bold mb-2">XP Calculation</h3>
      <p className="text-white/80 text-xs mb-2">Your XP is computed from three contribution types, boosted by streak:</p>
      <Formula>
        Base XP = (commits x 100) + (merges x 150) + (files created x 50)<br />
        Streak Bonus = min(50%, streak_days x 10%)<br />
        <span className="text-amber-300">Final XP = floor(Base XP x (1 + Streak Bonus))</span>
      </Formula>

      <table className="w-full mt-3 mb-4">
        <thead>
          <tr className="bg-black/30">
            <TableHeader>Source</TableHeader>
            <TableHeader>XP per unit</TableHeader>
            <TableHeader>Example</TableHeader>
          </tr>
        </thead>
        <tbody>
          <tr><TableCell>Commit</TableCell><TableCell className="text-amber-300">100 XP</TableCell><TableCell className="text-white/60">50 commits = 5,000 XP</TableCell></tr>
          <tr><TableCell>Merge</TableCell><TableCell className="text-amber-300">150 XP</TableCell><TableCell className="text-white/60">10 merges = 1,500 XP</TableCell></tr>
          <tr><TableCell>File Created</TableCell><TableCell className="text-amber-300">50 XP</TableCell><TableCell className="text-white/60">20 files = 1,000 XP</TableCell></tr>
        </tbody>
      </table>

      <h3 className="text-amber-300/80 text-sm font-bold mb-2">Streak Multiplier</h3>
      <p className="text-white/80 text-xs mb-2">
        Each consecutive day with at least 1 commit adds +10% to your XP, up to a maximum of +50% (5-day streak).
      </p>

      <h3 className="text-amber-300/80 text-sm font-bold mb-2">Level Thresholds</h3>
      <table className="w-full">
        <thead>
          <tr className="bg-black/30">
            <TableHeader>Level</TableHeader>
            <TableHeader>XP Required</TableHeader>
            <TableHeader>Level</TableHeader>
            <TableHeader>XP Required</TableHeader>
          </tr>
        </thead>
        <tbody>
          {[0, 1, 2, 3, 4].map((i) => {
            const thresholds = [0, 500, 1500, 3000, 6000, 10000, 15000, 22000, 30000, 40000];
            return (
              <tr key={i}>
                <TableCell className="text-amber-300">{i}</TableCell>
                <TableCell>{thresholds[i]?.toLocaleString()}</TableCell>
                <TableCell className="text-amber-300">{i + 5}</TableCell>
                <TableCell>{thresholds[i + 5]?.toLocaleString() || `${(40000 + (i) * 15000).toLocaleString()}+`}</TableCell>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="text-white/60 text-[10px] mt-1">Beyond level 9, each level requires an additional 15,000 XP.</p>
    </div>
  );
}

function AgesTab() {
  return (
    <div>
      <SectionTitle>📜 Historical Ages</SectionTitle>
      <p className="text-white/80 text-xs mb-3">
        Your civilization advances through 6 ages as you earn XP. Each age unlocks higher population caps,
        new building styles, and distinct terrain colors.
      </p>

      <table className="w-full">
        <thead>
          <tr className="bg-black/30">
            <TableHeader>Age</TableHeader>
            <TableHeader>XP Required</TableHeader>
            <TableHeader>Max Population</TableHeader>
            <TableHeader>Building Style</TableHeader>
          </tr>
        </thead>
        <tbody>
          {AGE_DEFINITIONS.map((age) => (
            <tr key={age.id}>
              <TableCell>
                <span className="mr-1">{age.ageEmoji}</span>
                <span style={{ color: age.borderColor }}>{age.name}</span>
              </TableCell>
              <TableCell className="text-amber-300 tabular-nums">{age.xpThreshold.toLocaleString()}</TableCell>
              <TableCell className="tabular-nums">{age.maxPopulation}</TableCell>
              <TableCell className="text-white/60">
                {age.id === "stone" && "Huts, rock piles, lean-tos"}
                {age.id === "bronze" && "Mud-brick houses, granaries"}
                {age.id === "iron" && "Stone towers, amphitheaters"}
                {age.id === "medieval" && "Cathedrals, castle keeps"}
                {age.id === "imperial" && "Palaces, treasuries, arches"}
                {age.id === "modern" && "Glass towers, data centers"}
              </TableCell>
            </tr>
          ))}
        </tbody>
      </table>

      <h3 className="text-amber-300/80 text-sm font-bold mt-4 mb-2">Building Scale by Age</h3>
      <p className="text-white/80 text-xs mb-2">
        Earlier ages have shorter, wider buildings. Modern ages have taller structures.
      </p>
      <table className="w-full">
        <thead>
          <tr className="bg-black/30">
            <TableHeader>Age</TableHeader>
            <TableHeader>Height Scale</TableHeader>
            <TableHeader>Width Scale</TableHeader>
          </tr>
        </thead>
        <tbody>
          {[
            { age: "Stone", h: "20%", w: "180%" },
            { age: "Bronze", h: "30%", w: "150%" },
            { age: "Iron", h: "45%", w: "130%" },
            { age: "Medieval", h: "60%", w: "120%" },
            { age: "Imperial", h: "80%", w: "110%" },
            { age: "Modern", h: "100%", w: "100%" },
          ].map((r) => (
            <tr key={r.age}>
              <TableCell>{r.age}</TableCell>
              <TableCell className="text-amber-300">{r.h}</TableCell>
              <TableCell className="text-amber-300">{r.w}</TableCell>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TerritoryTab() {
  return (
    <div>
      <SectionTitle>🗺️ Territory System</SectionTitle>

      <h3 className="text-amber-300/80 text-sm font-bold mb-2">Hex Grid</h3>
      <p className="text-white/80 text-xs mb-2">
        The world is a flat-top hexagonal grid with radius 15 (~721 tiles).
        Each hex tile can be claimed by a contributor based on influence.
      </p>

      <h3 className="text-amber-300/80 text-sm font-bold mb-2">Territory Size</h3>
      <Formula>
        Territory (hexes) = floor(log2(commits + 1) x 6) + 1
      </Formula>
      <table className="w-full mt-2 mb-4">
        <thead>
          <tr className="bg-black/30">
            <TableHeader>Commits</TableHeader>
            <TableHeader>Territory Size</TableHeader>
            <TableHeader>Commits</TableHeader>
            <TableHeader>Territory Size</TableHeader>
          </tr>
        </thead>
        <tbody>
          {[
            [1, 1, 8, 19],
            [2, 7, 16, 25],
            [4, 13, 32, 31],
            [64, 37, 128, 43],
          ].map(([c1, t1, c2, t2], i) => (
            <tr key={i}>
              <TableCell>{c1}</TableCell>
              <TableCell className="text-amber-300">{t1} hexes</TableCell>
              <TableCell>{c2}</TableCell>
              <TableCell className="text-amber-300">{t2} hexes</TableCell>
            </tr>
          ))}
        </tbody>
      </table>

      <h3 className="text-amber-300/80 text-sm font-bold mb-2">Influence Propagation</h3>
      <Formula>
        Influence = (totalCommits + recentCommits x 5) / (1 + distance^1.5)
      </Formula>
      <p className="text-white/80 text-xs mb-2">
        Recent commits (last 7 days) have 5x weight, encouraging active contributors to expand.
      </p>

      <h3 className="text-amber-300/80 text-sm font-bold mb-2">Contested Tiles</h3>
      <p className="text-white/80 text-xs">
        A tile is <span className="text-orange-400">contested</span> when the top influencer&apos;s strength is less than 1.5x the
        second-highest. Contested tiles pulse between the two owner colors.
      </p>
    </div>
  );
}

function PopulationTab() {
  return (
    <div>
      <SectionTitle>👥 Population & Workers</SectionTitle>

      <h3 className="text-amber-300/80 text-sm font-bold mb-2">Population Formula</h3>
      <Formula>
        Base = floor(sqrt(XP / 100))<br />
        Multiplied = floor(Base x Age Multiplier)<br />
        <span className="text-amber-300">Population = min(Age Max Pop, max(1, Multiplied))</span>
      </Formula>

      <table className="w-full mt-2 mb-4">
        <thead>
          <tr className="bg-black/30">
            <TableHeader>Age</TableHeader>
            <TableHeader>Multiplier</TableHeader>
            <TableHeader>Max Pop</TableHeader>
            <TableHeader>Example (10K XP)</TableHeader>
          </tr>
        </thead>
        <tbody>
          {[
            { age: "Stone", mult: "1.0x", max: 5, ex: "5" },
            { age: "Bronze", mult: "1.2x", max: 8, ex: "8" },
            { age: "Iron", mult: "1.5x", max: 12, ex: "12" },
            { age: "Medieval", mult: "2.0x", max: 18, ex: "18" },
            { age: "Imperial", mult: "2.5x", max: 25, ex: "25" },
            { age: "Modern", mult: "3.0x", max: 35, ex: "30" },
          ].map((r) => (
            <tr key={r.age}>
              <TableCell>{r.age}</TableCell>
              <TableCell className="text-amber-300">{r.mult}</TableCell>
              <TableCell>{r.max}</TableCell>
              <TableCell className="text-white/60">{r.ex} workers</TableCell>
            </tr>
          ))}
        </tbody>
      </table>

      <h3 className="text-amber-300/80 text-sm font-bold mb-2">Worker Types</h3>
      <p className="text-white/80 text-xs mb-2">Workers are assigned based on your file type distribution:</p>
      <table className="w-full">
        <thead>
          <tr className="bg-black/30">
            <TableHeader>Worker</TableHeader>
            <TableHeader>File Types</TableHeader>
            <TableHeader>Behavior</TableHeader>
          </tr>
        </thead>
        <tbody>
          <tr><TableCell>🌾 Farmer</TableCell><TableCell className="text-white/70">.md, .txt, .rst, .mdx</TableCell><TableCell className="text-white/60">Gathers at outer fields</TableCell></tr>
          <tr><TableCell>⛏️ Miner</TableCell><TableCell className="text-white/70">.ts, .js, .py, .go, etc.</TableCell><TableCell className="text-white/60">Works between buildings</TableCell></tr>
          <tr><TableCell>🔨 Builder</TableCell><TableCell className="text-white/70">.tsx, .jsx, .css, .html</TableCell><TableCell className="text-white/60">Constructs at build sites</TableCell></tr>
          <tr><TableCell>📖 Scholar</TableCell><TableCell className="text-white/70">.test.*, .spec.*</TableCell><TableCell className="text-white/60">Studies at monuments</TableCell></tr>
        </tbody>
      </table>
      <p className="text-white/60 text-[10px] mt-1">Minimum 1 of each type if population &gt;= 4. Max 15 rendered per village.</p>

      <h3 className="text-amber-300/80 text-sm font-bold mt-4 mb-2">Worker Behavior</h3>
      <p className="text-white/80 text-xs mb-2">Workers follow an AI loop cycling through three states:</p>
      <div className="space-y-1.5 text-xs text-white/80 leading-relaxed">
        <p><span className="text-amber-300">Idle</span> — stands in place for 1–3 seconds.</p>
        <p><span className="text-amber-300">Walking</span> — moves toward a waypoint specific to their type (e.g. farmers roam outer fields, scholars visit monuments).</p>
        <p><span className="text-amber-300">Working</span> — performs a task at the waypoint for 2–5 seconds, then returns to idle.</p>
      </div>
      <p className="text-white/60 text-[10px] mt-2">Workers of inactive contributors (no commits today) sit still at 50% opacity.</p>
    </div>
  );
}

function BuildingsTab() {
  const buildings = [
    { style: "officeTower", emoji: "🏢", label: "Office Tower", files: ".tsx, .jsx, .py, .go, .java" },
    { style: "dataCenter", emoji: "🖥️", label: "Data Center", files: ".ts, .js, .sql, .graphql" },
    { style: "artGallery", emoji: "🎨", label: "Art Gallery", files: ".css, .scss, .sass, .less" },
    { style: "factory", emoji: "🏭", label: "Factory", files: ".test.*, .spec.*, .sh" },
    { style: "warehouse", emoji: "📦", label: "Warehouse", files: ".json, .yaml, .yml, .toml" },
    { style: "library", emoji: "📚", label: "Library", files: ".md, .mdx, .txt, .rst" },
    { style: "monument", emoji: "🏛️", label: "Monument", files: ".html, .htm" },
    { style: "controlTower", emoji: "🗼", label: "Control Tower", files: ".config.*, tsconfig.json" },
    { style: "bunker", emoji: "🏚️", label: "Bunker", files: ".env, .gitignore, .npmrc" },
    { style: "house", emoji: "🏠", label: "House", files: "All other file types" },
  ];

  return (
    <div>
      <SectionTitle>🏗️ Building Types</SectionTitle>
      <p className="text-white/80 text-xs mb-3">
        Each file in your repository becomes a building. The file extension determines the building style.
        Building height reflects the file&apos;s commit count, scaled by the civilization&apos;s age.
      </p>

      <table className="w-full">
        <thead>
          <tr className="bg-black/30">
            <TableHeader>Building</TableHeader>
            <TableHeader>File Extensions</TableHeader>
          </tr>
        </thead>
        <tbody>
          {buildings.map((b) => (
            <tr key={b.style}>
              <TableCell>
                <span className="mr-1">{b.emoji}</span>
                {b.label}
              </TableCell>
              <TableCell className="text-white/70 text-[10px] font-mono">{b.files}</TableCell>
            </tr>
          ))}
        </tbody>
      </table>

      <h3 className="text-amber-300/80 text-sm font-bold mt-4 mb-2">Building Properties</h3>
      <div className="text-xs text-white/80 space-y-1">
        <p><span className="text-amber-300">Height</span> = commit count of the file (scaled by age)</p>
        <p><span className="text-amber-300">Width</span> = based on total lines of code</p>
        <p><span className="text-amber-300">Color</span> = contributor&apos;s personal color</p>
        <p><span className="text-amber-300">Position</span> = placed on owned hex tiles within territory</p>
      </div>
    </div>
  );
}

function AchievementsTab() {
  return (
    <div>
      <SectionTitle>🏆 Achievements ({ACHIEVEMENTS.length})</SectionTitle>
      <p className="text-white/80 text-xs mb-3">
        Unlock achievements by hitting milestones. They appear as toast notifications in real time.
      </p>

      <table className="w-full">
        <thead>
          <tr className="bg-black/30">
            <TableHeader>Icon</TableHeader>
            <TableHeader>Achievement</TableHeader>
            <TableHeader>Condition</TableHeader>
          </tr>
        </thead>
        <tbody>
          {ACHIEVEMENTS.map((a) => (
            <tr key={a.id}>
              <TableCell className="text-center text-sm">{a.icon}</TableCell>
              <TableCell className="text-amber-300">{a.label}</TableCell>
              <TableCell className="text-white/70 text-[10px]">{a.description}</TableCell>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ControlsTab() {
  return (
    <div>
      <SectionTitle>🎮 Controls</SectionTitle>

      <h3 className="text-amber-300/80 text-sm font-bold mb-2">Cursor Modes (press 1-4)</h3>
      <table className="w-full mb-4">
        <thead>
          <tr className="bg-black/30">
            <TableHeader>Key</TableHeader>
            <TableHeader>Mode</TableHeader>
            <TableHeader>Left Mouse</TableHeader>
            <TableHeader>Right Mouse</TableHeader>
          </tr>
        </thead>
        <tbody>
          <tr><TableCell className="text-amber-300">1</TableCell><TableCell>👆 Select</TableCell><TableCell className="text-white/70">Click buildings/characters</TableCell><TableCell className="text-white/70">Rotate camera</TableCell></tr>
          <tr><TableCell className="text-amber-300">2</TableCell><TableCell>🔄 Orbit</TableCell><TableCell className="text-white/70">Rotate camera</TableCell><TableCell className="text-white/70">Pan camera</TableCell></tr>
          <tr><TableCell className="text-amber-300">3</TableCell><TableCell>✋ Pan</TableCell><TableCell className="text-white/70">Pan camera</TableCell><TableCell className="text-white/70">Rotate camera</TableCell></tr>
          <tr><TableCell className="text-amber-300">4</TableCell><TableCell>🔍 Inspect</TableCell><TableCell className="text-white/70">Inspect details</TableCell><TableCell className="text-white/70">Rotate camera</TableCell></tr>
        </tbody>
      </table>

      <h3 className="text-amber-300/80 text-sm font-bold mb-2">Camera</h3>
      <div className="text-xs text-white/80 space-y-1 mb-4">
        <p><span className="text-amber-300">Scroll wheel</span> — Zoom in/out</p>
        <p><span className="text-amber-300">Middle mouse drag</span> — Pan (in Orbit mode)</p>
        <p><span className="text-amber-300">Click contributor</span> — Camera flies to their village</p>
      </div>

      <h3 className="text-amber-300/80 text-sm font-bold mb-2">Keyboard Shortcuts</h3>
      <table className="w-full">
        <thead>
          <tr className="bg-black/30">
            <TableHeader>Key</TableHeader>
            <TableHeader>Action</TableHeader>
          </tr>
        </thead>
        <tbody>
          <tr><TableCell className="text-amber-300">H</TableCell><TableCell className="text-white/70">Toggle HUD visibility</TableCell></tr>
          <tr><TableCell className="text-amber-300">1-4</TableCell><TableCell className="text-white/70">Switch cursor mode</TableCell></tr>
          <tr><TableCell className="text-amber-300">Esc</TableCell><TableCell className="text-white/70">Close manual / clear selection</TableCell></tr>
        </tbody>
      </table>
    </div>
  );
}

function TabContent({ tab }: { tab: ManualTab }) {
  switch (tab) {
    case "overview": return <OverviewTab />;
    case "xp": return <XpTab />;
    case "ages": return <AgesTab />;
    case "territory": return <TerritoryTab />;
    case "population": return <PopulationTab />;
    case "buildings": return <BuildingsTab />;
    case "achievements": return <AchievementsTab />;
    case "controls": return <ControlsTab />;
  }
}

export function GameManual() {
  const showManual = useCityStore((s) => s.showManual);
  const toggleManual = useCityStore((s) => s.toggleManual);
  const [activeTab, setActiveTab] = useState<ManualTab>("overview");

  // Escape key to close
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape" && showManual) toggleManual();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [showManual, toggleManual]);

  if (!showManual) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center animate-fade-in pointer-events-auto">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={toggleManual} />

      {/* Modal */}
      <div className="relative w-[90vw] max-w-4xl h-[80vh] bg-gray-900/95 border border-amber-500/30 rounded-lg flex overflow-hidden animate-scale-in">
        {/* Tab sidebar */}
        <nav className="w-44 border-r border-amber-500/20 p-2 flex flex-col gap-0.5 overflow-y-auto shrink-0">
          <div className="text-[9px] text-amber-400/50 tracking-widest px-2 py-2 font-bold">
            📖 GAME MANUAL
          </div>
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`text-left px-3 py-2 rounded text-xs transition-all ${
                activeTab === tab.id
                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                  : "text-white/70 hover:text-white/70 hover:bg-white/5 border border-transparent"
              }`}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </nav>

        {/* Content area */}
        <div className="flex-1 overflow-y-auto p-6">
          <button
            onClick={toggleManual}
            className="absolute top-3 right-3 w-7 h-7 flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 rounded transition-all text-sm"
          >
            X
          </button>
          <TabContent tab={activeTab} />
        </div>
      </div>
    </div>
  );
}
