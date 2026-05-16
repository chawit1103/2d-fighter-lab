import { getMoveDefinition } from "./fighterStyles";
import type {
  ActiveAttack,
  AttackKind,
  ComboDefinition,
  FighterRuntime,
} from "./types";

const BLOCK_DAMAGE_MULTIPLIER = 0.25;

export interface CombatResolution {
  hit: boolean;
  blocked: boolean;
  damage: number;
  defeated: boolean;
  eventText?: string;
  defender: FighterRuntime;
}

export function canStartAttack(fighter: FighterRuntime, now: number): boolean {
  return (
    fighter.health > 0 &&
    !fighter.activeAttack &&
    now >= fighter.cooldownUntil &&
    now >= fighter.stunUntil
  );
}

export function startAttack(
  fighter: FighterRuntime,
  kind: AttackKind,
  now: number,
  combo?: ComboDefinition,
): FighterRuntime {
  const move = getMoveDefinition(fighter.styleId, kind);
  const comboMultiplier = combo?.damageMultiplier ?? 1;
  const activeAttack: ActiveAttack = {
    id: `${fighter.assetId}-${kind}-${now}`,
    kind,
    label: move.label,
    startedAt: now,
    impactAt: now + move.startupMs,
    endsAt: now + move.startupMs + move.recoveryMs,
    range: move.range,
    damage: Math.round(move.damage * comboMultiplier * fighter.damageMultiplier),
    hitStunMs: move.hitStunMs + (combo?.stunBonusMs ?? 0),
    knockback: move.knockback + (combo ? 80 : 0),
    comboId: combo?.id,
    comboName: combo?.name,
    comboHitCount: combo?.hitCount,
    hitResolved: false,
  };

  return {
    ...fighter,
    activeAttack,
    cooldownUntil: activeAttack.endsAt + move.cooldownMs,
  };
}

export function cleanupAttack(fighter: FighterRuntime, now: number): FighterRuntime {
  if (fighter.activeAttack && now >= fighter.activeAttack.endsAt) {
    return {
      ...fighter,
      activeAttack: undefined,
    };
  }

  return fighter;
}

export function isInAttackRange(
  attacker: FighterRuntime,
  defender: FighterRuntime,
  attack: ActiveAttack,
): boolean {
  const directionToDefender =
    defender.x === attacker.x ? attacker.facing : defender.x > attacker.x ? 1 : -1;
  const horizontalDistance = Math.abs(attacker.x - defender.x);
  const verticalDistance = Math.abs(attacker.y - defender.y);
  const reach = attack.range + attacker.width * 0.5 + defender.width * 0.35;

  return (
    attacker.facing === directionToDefender &&
    horizontalDistance <= reach &&
    verticalDistance <= 96
  );
}

function isFacingAttacker(
  defender: FighterRuntime,
  attacker: FighterRuntime,
): boolean {
  const directionToAttacker = attacker.x < defender.x ? -1 : 1;
  return defender.facing === directionToAttacker;
}

export function resolveAttackImpact(
  attacker: FighterRuntime,
  defender: FighterRuntime,
  now: number,
): { attacker: FighterRuntime; resolution?: CombatResolution } {
  const attack = attacker.activeAttack;

  if (attacker.health <= 0 || !attack || attack.hitResolved || now < attack.impactAt) {
    return { attacker };
  }

  const resolvedAttacker = {
    ...attacker,
    activeAttack: {
      ...attack,
      hitResolved: true,
    },
  };

  if (!isInAttackRange(attacker, defender, attack)) {
    return {
      attacker: resolvedAttacker,
      resolution: {
        hit: false,
        blocked: false,
        damage: 0,
        defeated: defender.health <= 0,
        defender,
        eventText: "Whiff",
      },
    };
  }

  const blocked =
    defender.isBlocking && defender.isGrounded && isFacingAttacker(defender, attacker);
  const damage = Math.max(
    1,
    Math.round(
      attack.damage *
        defender.defenseMultiplier *
        (blocked ? BLOCK_DAMAGE_MULTIPLIER : 1),
    ),
  );
  const nextHealth = Math.max(0, defender.health - damage);
  const knockbackDirection = attacker.x < defender.x ? 1 : -1;
  const nextDefender: FighterRuntime = {
    ...defender,
    health: nextHealth,
    stunUntil: blocked ? defender.stunUntil : now + attack.hitStunMs,
    vx: blocked
      ? defender.vx + knockbackDirection * 40
      : defender.vx + knockbackDirection * attack.knockback,
  };

  return {
    attacker: resolvedAttacker,
    resolution: {
      hit: true,
      blocked,
      damage,
      defeated: nextHealth <= 0,
      defender: nextDefender,
      eventText: attack.comboName
        ? `${attack.comboHitCount ?? 3} Hit Combo: ${attack.comboName}`
        : blocked
          ? "Blocked"
          : `${attack.label} hit`,
    },
  };
}
