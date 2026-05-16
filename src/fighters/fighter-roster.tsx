"use client";

import type { CSSProperties } from "react";
import { formatComboSequence, getComboDefinition } from "@/game/comboSystem";
import { getStyleDefinition } from "@/game/fighterStyles";
import type { FighterAsset } from "./fighter-types";

interface FighterRosterProps {
  fighters: FighterAsset[];
  selectedFighterId?: string;
  isUploading: boolean;
  canStart: boolean;
  onSelectFighter: (fighterId: string) => void;
  onDeleteFighter: (fighterId: string) => void;
  onReplaceFighter: (fighterId: string, files: File[]) => void;
  onStartFight: () => void;
}

function statLabel(label: string, value: number) {
  return (
    <span>
      {label} <strong>{value}</strong>
    </span>
  );
}

export function FighterRoster({
  fighters,
  selectedFighterId,
  isUploading,
  canStart,
  onSelectFighter,
  onDeleteFighter,
  onReplaceFighter,
  onStartFight,
}: FighterRosterProps) {
  const selectedFighter = fighters.find((fighter) => fighter.id === selectedFighterId);

  return (
    <section className="selectionPanel" aria-label="Select fighter">
      <div className="panelHeader">
        <div>
          <h2>Select Fighter</h2>
          <p>CPU picks from the remaining roster when the fight starts.</p>
        </div>
      </div>

      {fighters.length === 0 ? (
        <div className="emptyState">
          <strong>No fighters loaded</strong>
          <span>Upload at least two original images or add the demo roster to start a match.</span>
        </div>
      ) : (
        <div className="rosterGrid">
          {fighters.map((fighter) => {
            const style = getStyleDefinition(fighter.fightingStyle);
            const combo = getComboDefinition(fighter.fightingStyle);
            const selected = selectedFighterId === fighter.id;

            return (
              <article
                key={fighter.id}
                className={`fighterCard ${selected ? "selected" : ""}`}
                style={{ "--accent": fighter.accent } as CSSProperties}
              >
                <button
                  type="button"
                  className="fighterSelectButton"
                  onClick={() => onSelectFighter(fighter.id)}
                  aria-pressed={selected}
                >
                  <span className="portraitFrame">
                    {fighter.imageDataUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={fighter.imageDataUrl} alt="" />
                    ) : (
                      <span className="demoPortrait" />
                    )}
                  </span>
                  <span className="fighterInfo">
                    <strong>{fighter.displayName}</strong>
                    <small>{style.label}</small>
                    <em>{formatComboSequence(combo)}</em>
                  </span>
                </button>

                <div className="statGrid">
                  {statLabel("HP", fighter.baseStats.health)}
                  {statLabel("SPD", fighter.baseStats.speed)}
                  {statLabel("ATK", fighter.baseStats.attackPower)}
                  {statLabel("DEF", fighter.baseStats.defense)}
                  {statLabel("COM", fighter.baseStats.comboSpeed)}
                </div>

                <div className="fighterActions">
                  <label className="miniFileButton">
                    Replace
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(event) => {
                        onReplaceFighter(fighter.id, Array.from(event.target.files ?? []));
                        event.target.value = "";
                      }}
                      disabled={isUploading}
                    />
                  </label>
                  <button
                    type="button"
                    className="textButton"
                    onClick={() => onDeleteFighter(fighter.id)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="startPanel">
        {selectedFighter ? (
          <button
            type="button"
            className="primaryButton"
            onClick={onStartFight}
            disabled={!canStart}
          >
            Start Fight
          </button>
        ) : null}
        {fighters.length < 2 ? (
          <p className="helperText">At least 2 fighters are required to start.</p>
        ) : null}
      </div>
    </section>
  );
}
