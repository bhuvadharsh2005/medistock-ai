import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { INITIAL_INVENTORY } from '../../data/mockData';
import { MaterialIcon } from '../MaterialIcon';

interface TopologyNode {
  readonly id: string;
  readonly name: string;
  readonly inventoryKey: string | null;
  readonly cx: number;
  readonly cy: number;
  readonly r: number;
  readonly color: string;
  readonly badge: string;
  readonly statusLabel: string;
  readonly statusTone: 'primary' | 'error' | 'success' | 'warning' | 'secondary';
  readonly corridorNote: string;
  readonly labelY: number;
}

const NODES: readonly TopologyNode[] = [
  {
    id: 'stjude',
    name: 'St. Jude Regional',
    inventoryKey: 'St. Jude Regional',
    cx: 310,
    cy: 115,
    r: 24,
    color: '#005B59',
    badge: 'HUB',
    statusLabel: 'Central Hub · 94% Health',
    statusTone: 'primary',
    corridorNote: 'Central cold-chain hub routing 25u Insulin Glargine to Metro General.',
    labelY: 154,
  },
  {
    id: 'metro',
    name: 'Metro General',
    inventoryKey: 'Metro General',
    cx: 140,
    cy: 65,
    r: 18,
    color: '#C83232',
    badge: '-3d',
    statusLabel: 'Critical Shortage (3d left)',
    statusTone: 'error',
    corridorNote: 'Receiving emergency 25u Insulin Glargine transfer from St. Jude (18 min).',
    labelY: 38,
  },
  {
    id: 'northside',
    name: 'Northside Hub',
    inventoryKey: 'Northside Hub',
    cx: 470,
    cy: 65,
    r: 18,
    color: '#0F7653',
    badge: '+60',
    statusLabel: 'Surplus Donor · 98% Health',
    statusTone: 'success',
    corridorNote: 'High-demand hub absorbing 80u Ceftriaxone 1g from Mercy Valley.',
    labelY: 38,
  },
  {
    id: 'mercy',
    name: 'Mercy Valley',
    inventoryKey: 'Mercy Valley',
    cx: 180,
    cy: 185,
    r: 16,
    color: '#B45309',
    badge: 'Exp',
    statusLabel: 'Near Expiry (6d left)',
    statusTone: 'warning',
    corridorNote: 'Redistributing 80 near-expiry Ceftriaxone vials before Dec 13.',
    labelY: 216,
  },
  {
    id: 'riverview',
    name: 'Riverview Clinic',
    inventoryKey: null,
    cx: 450,
    cy: 185,
    r: 16,
    color: '#1D5A9A',
    badge: '96%',
    statusLabel: 'Healthy Clinic · 96% Health',
    statusTone: 'secondary',
    corridorNote: 'Connected regional clinic with balanced safety stock.',
    labelY: 216,
  },
];

interface Corridor {
  readonly id: string;
  readonly fromId: string;
  readonly toId: string;
  readonly stroke: string;
  readonly dashed: boolean;
}

const CORRIDORS: readonly Corridor[] = [
  { id: 'c1', fromId: 'metro', toId: 'stjude', stroke: '#005B59', dashed: true },
  { id: 'c2', fromId: 'stjude', toId: 'northside', stroke: '#1D5A9A', dashed: false },
  { id: 'c3', fromId: 'stjude', toId: 'mercy', stroke: '#E87D42', dashed: true },
  { id: 'c4', fromId: 'stjude', toId: 'riverview', stroke: '#0F7653', dashed: false },
];

export const RegionalSupplyTopology: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>('stjude');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const activeId = hoveredId ?? selectedId;

  const facilityStats = useMemo(() => {
    const map: Record<string, { batches: number; units: number }> = {};
    for (const item of INITIAL_INVENTORY) {
      if (!map[item.facility]) {
        map[item.facility] = { batches: 0, units: 0 };
      }
      map[item.facility].batches += 1;
      map[item.facility].units += item.qty;
    }
    return map;
  }, []);

  const activeNode = NODES.find((n) => n.id === activeId) ?? NODES[0];
  const stats = activeNode.inventoryKey ? facilityStats[activeNode.inventoryKey] : null;

  return (
    <article className="lg:col-span-7 bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-6 border border-light-outline-variant/50 shadow-sm flex flex-col gap-4 ms-card">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-title text-title-lg text-light-on-surface">Regional Supply Topology</h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Click or hover any facility node to inspect live corridors
          </p>
        </div>
        <span className="font-label text-label-md px-3 py-1 rounded-full bg-light-primary-container text-light-on-primary-container">
          4 Active Routes
        </span>
      </header>

      <div className="w-full rounded-md bg-gradient-to-br from-light-secondary-container/40 via-light-surface to-light-primary-container/30 border border-light-outline-variant/40 p-4 flex flex-col gap-3">
        <svg viewBox="0 0 600 232" className="w-full h-52 select-none" role="img" aria-label="Interactive healthcare facility network map">
          {/* Transfer Corridor Lines */}
          {CORRIDORS.map((c) => {
            const from = NODES.find((n) => n.id === c.fromId)!;
            const to = NODES.find((n) => n.id === c.toId)!;
            const isConnected = activeId === 'stjude' || c.fromId === activeId || c.toId === activeId;

            return (
              <line
                key={c.id}
                x1={from.cx}
                y1={from.cy}
                x2={to.cx}
                y2={to.cy}
                stroke={c.stroke}
                strokeWidth={isConnected ? 2.8 : 1.5}
                strokeOpacity={isConnected ? 0.95 : 0.25}
                strokeDasharray={c.dashed ? '6 4' : undefined}
                className={c.dashed && isConnected ? 'ms-corridor-flow' : undefined}
                style={{ transition: 'stroke-opacity 200ms ease, stroke-width 200ms ease' }}
              />
            );
          })}

          {/* Interactive Facility Nodes */}
          {NODES.map((node) => {
            const isActive = activeId === node.id;
            return (
              <g
                key={node.id}
                role="button"
                tabIndex={0}
                aria-label={`${node.name}: ${node.statusLabel}`}
                onClick={() => setSelectedId(node.id)}
                onMouseEnter={() => setHoveredId(node.id)}
                onMouseLeave={() => setHoveredId(null)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedId(node.id);
                  }
                }}
                className="cursor-pointer focus:outline-none"
              >
                {/* Selection Halo */}
                {isActive && (
                  <circle
                    cx={node.cx}
                    cy={node.cy}
                    r={node.r + 6}
                    fill="none"
                    stroke={node.color}
                    strokeWidth="2"
                    strokeOpacity="0.35"
                  />
                )}
                <circle
                  cx={node.cx}
                  cy={node.cy}
                  r={isActive ? node.r + 2 : node.r}
                  fill={node.color}
                  stroke="#FFFFFF"
                  strokeWidth={isActive ? 2.5 : 1.5}
                  style={{ transition: 'r 180ms ease, stroke-width 180ms ease' }}
                />
                <text
                  x={node.cx}
                  y={node.cy + 4}
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize={node.id === 'stjude' ? 11 : 10}
                  fontWeight="600"
                  fontFamily="Inter, sans-serif"
                  pointerEvents="none"
                >
                  {node.badge}
                </text>
                <text
                  x={node.cx}
                  y={node.labelY}
                  textAnchor="middle"
                  fill="#1E242B"
                  fontSize="12"
                  fontWeight={isActive ? '700' : '600'}
                  fontFamily="Inter, sans-serif"
                  pointerEvents="none"
                >
                  {node.name}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Simple Visual Legend */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-light-outline-variant/30 text-label-sm text-light-on-surface-variant">
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-light-primary" />
              Hub
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-light-error" />
              Shortage
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-warning" />
              Near Expiry
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-success" />
              Surplus
            </span>
          </div>
          <span className="flex items-center gap-1.5">
            <span className="w-4 border-t-2 border-dashed border-light-primary" />
            Active Transfer
          </span>
        </div>
      </div>

      {/* Selected Node Inspector */}
      <div className="p-3.5 rounded-md bg-light-surface-container-low/70 border border-light-outline-variant/40 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-title text-title-md text-light-on-surface">{activeNode.name}</span>
            <span
              className={`px-2 py-0.5 rounded-full text-label-sm font-medium ${
                activeNode.statusTone === 'error'
                  ? 'bg-light-error-container text-light-on-error-container'
                  : activeNode.statusTone === 'warning'
                    ? 'bg-warning-container text-on-warning-container'
                    : activeNode.statusTone === 'success'
                      ? 'bg-success-container text-on-success-container'
                      : activeNode.statusTone === 'secondary'
                        ? 'bg-light-secondary-container text-light-on-secondary-container'
                        : 'bg-light-primary-container text-light-on-primary-container'
              }`}
            >
              {activeNode.statusLabel}
            </span>
          </div>
          <p className="text-body-sm text-light-on-surface-variant">{activeNode.corridorNote}</p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {stats && (
            <div className="text-right">
              <p className="text-label-sm text-light-on-surface-variant">Tracked Stock</p>
              <p className="font-mono text-label-md font-semibold text-light-on-surface tabular-nums">
                {stats.batches} batches · {stats.units.toLocaleString()}u
              </p>
            </div>
          )}
          {activeNode.inventoryKey && (
            <Link
              to={`/inventory?facility=${encodeURIComponent(activeNode.inventoryKey)}`}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-light-primary text-light-on-primary text-label-sm font-medium ms-btn"
            >
              <span>Inspect</span>
              <MaterialIcon name="arrow_forward" className="text-[14px]" />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
};
