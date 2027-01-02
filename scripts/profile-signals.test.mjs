import assert from "node:assert/strict";
import test from "node:test";
import {
  buildRadialSvg,
  buildSignalBoardSvg,
  summarizeSignals,
} from "./profile-signals.mjs";

const fixture = {
  data: {
    user: {
      followers: { totalCount: 3 },
      contributionsCollection: {
        contributionCalendar: {
          totalContributions: 6,
          weeks: [
            {
              contributionDays: [
                { date: "2025-12-31", contributionCount: 1 },
                { date: "2026-01-01", contributionCount: 2 },
                { date: "2026-01-02", contributionCount: 4 },
              ],
            },
          ],
        },
      },
      repositories: {
        totalCount: 2,
        nodes: [
          {
            name: "q253595422",
            isFork: false,
            stargazerCount: 0,
            forkCount: 0,
            primaryLanguage: null,
            description: null,
            url: "https://github.com/q253595422/q253595422",
          },
          {
            name: "demo",
            isFork: false,
            stargazerCount: 7,
            forkCount: 1,
            primaryLanguage: { name: "TypeScript" },
            description: "demo",
            url: "https://github.com/q253595422/demo",
          },
        ],
      },
    },
  },
};

test("summarizeSignals filters the selected year and aggregates repos", () => {
  const signals = summarizeSignals(fixture, 2026);
  assert.equal(signals.yearTotal, 6);
  assert.equal(signals.totalStars, 7);
  assert.equal(signals.publicRepos, 2);
  assert.equal(signals.originalRepos, 1);
  assert.equal(signals.languages[0].name, "TypeScript");
  assert.equal(signals.days.length, 2);
});

test("SVG renderers produce valid self-contained artwork", () => {
  const signals = summarizeSignals(fixture, 2026);
  const pulse = buildRadialSvg(signals);
  const board = buildSignalBoardSvg(signals);
  assert.match(pulse, /^<svg /);
  assert.match(pulse, /2026 CONTRIBUTIONS/);
  assert.match(pulse, /data-date="2026-01-02"/);
  assert.match(board, /TOTAL STARS/);
  assert.match(board, />7</);
});
