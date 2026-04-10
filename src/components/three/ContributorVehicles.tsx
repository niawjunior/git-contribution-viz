"use client";

import { Suspense } from "react";
import { useCityStore } from "@/lib/store";
import { VillagerGroup } from "./VillagerGroup";

export function ContributorVehicles() {
  const normalLayout = useCityStore((s) => s.layout);
  const replayActive = useCityStore((s) => s.replayActive);
  const replayLayout = useCityStore((s) => s.replayLayout);
  const layout = replayActive && replayLayout ? replayLayout : normalLayout;
  const selectedContributor = useCityStore((s) => s.selectedContributor);
  const setSelectedContributor = useCityStore((s) => s.setSelectedContributor);
  const constructionSites = useCityStore((s) => s.constructionSites);

  if (!layout) return null;

  // Check if a contributor has active construction
  const hasActiveConstruction = (contributorName: string) => {
    const village = layout.villages.find(
      (v) => v.contributor.name === contributorName
    );
    if (!village) return false;
    return village.buildings.some((b) => {
      const t = constructionSites.get(b.fileNode.path);
      return t !== undefined && Date.now() - t < 4000;
    });
  };

  return (
    <group>
      {layout.villages.map((village, idx) => (
        <Suspense key={`${village.contributor.name}-${idx}`} fallback={null}>
          <VillagerGroup
            village={village}
            isSelected={selectedContributor === village.contributor.name}
            isConstructing={hasActiveConstruction(village.contributor.name)}
            onSelect={() =>
              setSelectedContributor(
                selectedContributor === village.contributor.name
                  ? null
                  : village.contributor.name
              )
            }
          />
        </Suspense>
      ))}
    </group>
  );
}
