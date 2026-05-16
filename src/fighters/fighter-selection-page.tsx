"use client";

import type { FighterAsset } from "./fighter-types";
import { FighterRoster } from "./fighter-roster";
import { FighterUpload } from "./fighter-upload";

interface FighterSelectionPageProps {
  fighters: FighterAsset[];
  selectedFighterId?: string;
  uploadError?: string;
  isUploading: boolean;
  canStart: boolean;
  onUploadFiles: (files: File[]) => void;
  onAddDemoRoster: () => void;
  onClearRoster: () => void;
  onSelectFighter: (fighterId: string) => void;
  onDeleteFighter: (fighterId: string) => void;
  onReplaceFighter: (fighterId: string, files: File[]) => void;
  onStartFight: () => void;
}

export function FighterSelectionPage({
  fighters,
  selectedFighterId,
  uploadError,
  isUploading,
  canStart,
  onUploadFiles,
  onAddDemoRoster,
  onClearRoster,
  onSelectFighter,
  onDeleteFighter,
  onReplaceFighter,
  onStartFight,
}: FighterSelectionPageProps) {
  return (
    <div className="controlDeck">
      <div>
        <FighterUpload
          fighterCount={fighters.length}
          isUploading={isUploading}
          uploadError={uploadError}
          onUploadFiles={onUploadFiles}
          onAddDemoRoster={onAddDemoRoster}
          onClearRoster={onClearRoster}
        />

        <div className="helpGrid">
          <span>Move: Arrow keys or WASD</span>
          <span>Jump: Up, W, or I</span>
          <span>Light / Heavy / Special: J / K / L</span>
          <span>Crouch and block: Down or S</span>
        </div>
      </div>

      <FighterRoster
        fighters={fighters}
        selectedFighterId={selectedFighterId}
        isUploading={isUploading}
        canStart={canStart}
        onSelectFighter={onSelectFighter}
        onDeleteFighter={onDeleteFighter}
        onReplaceFighter={onReplaceFighter}
        onStartFight={onStartFight}
      />
    </div>
  );
}
