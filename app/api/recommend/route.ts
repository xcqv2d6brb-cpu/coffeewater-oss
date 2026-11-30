import { NextRequest, NextResponse } from 'next/server';
import { watersForCountry } from '@/lib/waters';
import { scoreWater, type Water } from '@/lib/scoring';
import { PROFILES } from '@/data/brewing-profiles';
import { findBestMix, mixWorthShowing } from '@/lib/mixing';
import { isDeRegion } from '@/lib/regions';

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { country, brewMethod, retailers, region, single } = body as {
    country?: string;
    brewMethod: string;
    retailers?: string[];
    region?: string;
    single?: Water;
  };

  const profile = PROFILES.find((p) => p.id === brewMethod);
  if (!profile) {
    return NextResponse.json({ error: 'unknown brewMethod' }, { status: 400 });
  }

  // Zielzonen-Ranges des Profils fuer die Client-Skalen (MineralScale) --
  // die Komponenten kennen nur das Score-Ergebnis, nicht die Profil-Ranges,
  // deshalb reichen wir sie hier explizit durch statt sie clientseitig
  // erneut aus data/brewing-profiles.ts nachzuschlagen.
  const profileRanges = {
    totalHardness: profile.totalHardness,
    alkalinity: profile.alkalinity,
    maxSodium: profile.maxSodium,
  };

  if (single) {
    const score = scoreWater(single, profile);
    return NextResponse.json({
      profileId: profile.id,
      profile: profileRanges,
      single: { water: single, score },
    });
  }

  if (!country) {
    return NextResponse.json({ error: 'country required' }, { status: 400 });
  }

  const candidates = watersForCountry(country, retailers, region);
  const ranked = candidates
    .map((w) => ({ water: w, score: scoreWater(w, profile) }))
    .sort((a, b) => b.score.total - a.score.total);

  const allowRegional = Boolean(region && country === 'DE' && isDeRegion(region));
  const mix = findBestMix(candidates, profile, { allowRegional });
  const bestSingleScore = ranked[0]?.score.total ?? 0;

  return NextResponse.json({
    profileId: profile.id,
    profile: profileRanges,
    count: ranked.length,
    results: ranked,
    ...(mixWorthShowing(mix, bestSingleScore) ? { mix } : {}),
  });
}
