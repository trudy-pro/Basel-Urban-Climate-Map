import { ThemeToggle } from './ThemeToggle';
import { RainIntensity, type RainLevel } from './RainIntensity';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  HERO_ROOT,
  HERO_SLOT,
  INLET_X,
  JOURNEY_STEPS,
  PAVERS,
  PLANTED,
  ROOTZONE,
  SECTION_DISCLAIMER,
  SEEPAGE,
  SEWER,
  SLOTS,
  SUBSTRATE,
  substrateTop,
  surfaceY,
  type LayerId,
} from './section/geometry';
import { AboveGround, PlantedDepression, SpongeEdge, StreetDefs, StreetSurface } from './section/StreetLayers';
import { DeepGround, Drainage, Foundation, RootZone, Substrate } from './section/UndergroundLayers';
import { WaterSim } from './section/waterSim';

type Mode = 'above' | 'below' | 'both';
type JourneyState = 'idle' | 'playing' | 'paused' | 'done';


const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

interface Props {
  open: boolean;
  raining: boolean;
  intensity: RainLevel;
  onIntensity: (i: RainLevel) => void;
  onRain: () => void;
  flows: boolean;
  onFlows: () => void;
  onClose: () => void;
  /** Set when the section is opened from the guided journey, after following a drop on the map. */
  fromStreet?: { kind: 'tree' | 'green' | null } | null;
  /** opens the Underground page: the layers in 3D under the real street */
  onUnderground?: () => void;
  /** opens the before/after comparison page */
  onCompare: () => void;
}

/**
 * Explanatory street section (stylised, not to scale, not an engineering model): how rain moves over
 * and into a sponge-city street. Particles show the behaviour; arrows are secondary cues.
 */
export function SurfaceSection({ open, raining, intensity, onIntensity, onRain, flows, onFlows, onClose, fromStreet = null, onUnderground, onCompare }: Props) {
  const [mode, setMode] = useState<Mode>('above');
  const [journey, setJourney] = useState<JourneyState>('idle');
  const [step, setStep] = useState(0);
  const reduced = useMemo(reducedMotion, []);

  const particlesRef = useRef<SVGGElement>(null);
  const slotsRef = useRef<SVGGElement>(null);
  const moistureRef = useRef<SVGEllipseElement>(null);
  const topsoilWetRef = useRef<SVGPathElement>(null);
  const heroRef = useRef<SVGGElement>(null);
  const trailRef = useRef<SVGPathElement>(null);
  const rootsRef = useRef<SVGGElement>(null);
  const simRef = useRef<WaterSim | null>(null);

  /* ---------------------------------------------------------------- simulation lifecycle */
  useEffect(() => {
    if (!particlesRef.current || !slotsRef.current || !heroRef.current || !trailRef.current) return;
    const sim = new WaterSim(
      {
        particles: particlesRef.current,
        slots: Array.from(slotsRef.current.querySelectorAll('circle')),
        moisture: moistureRef.current,
        topsoilWet: topsoilWetRef.current,
        hero: heroRef.current,
        heroTrail: trailRef.current,
        roots: rootsRef.current ? Array.from(rootsRef.current.querySelectorAll('path')) : [],
      },
      {
        onStep: (i) => setStep(i),
        onEnd: () => setJourney('done'),
      },
      reduced,
    );
    sim.flowing = raining;
    sim.intensity = intensity;
    simRef.current = sim;
    return () => {
      sim.destroy();
      simRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  useEffect(() => {
    const sim = simRef.current;
    if (!sim) return;
    if (open) sim.start();
    else sim.stop();
  }, [open]);

  useEffect(() => {
    if (simRef.current) simRef.current.flowing = raining;
  }, [raining]);
  useEffect(() => {
    if (simRef.current) simRef.current.intensity = intensity;
  }, [intensity]);

  /* ---------------------------------------------------------------- journey controls */
  const startJourney = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    setMode('both');
    setStep(0);
    setJourney('playing');
    sim.playJourney();
  }, []);
  const togglePause = () => {
    const sim = simRef.current;
    if (!sim) return;
    sim.paused = !sim.paused;
    setJourney(sim.paused ? 'paused' : 'playing');
  };
  const skip = () => simRef.current?.skip();
  const endJourney = useCallback(() => {
    simRef.current?.stopJourney();
    if (simRef.current) simRef.current.paused = false;
    setJourney('idle');
  }, []);

  // reveal: open on the surface, then peel down into the ground; from the map journey, start the drop
  useEffect(() => {
    if (!open) {
      endJourney();
      return;
    }
    setMode('above');
    const t = setTimeout(() => setMode('both'), 900);
    const t2 = fromStreet ? setTimeout(startJourney, 2300) : 0;
    return () => {
      clearTimeout(t);
      clearTimeout(t2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const exploreLayers = () => {
    endJourney();
    onUnderground?.();
  };

  const showAbove = mode !== 'below';
  const showBelow = mode !== 'above';
  const journeyOn = journey === 'playing' || journey === 'paused';
  const activeLayer: LayerId | null = journeyOn ? JOURNEY_STEPS[step].layer : null;

  return (
    <section className={`surface ${open ? 'is-open' : ''}`} aria-hidden={!open} aria-label="Above and below the surface">
      <header className="surface__head">
        <div>
          {fromStreet ? (
            <>
              <p className="eyebrow">
                <span className="jcard__step">5 / 5</span> Beneath the street · Therwilerstrasse
              </p>
              <h2>Under the {fromStreet.kind === 'green' ? 'planted area' : 'tree pit'} your drop reached</h2>
            </>
          ) : (
            <>
              <p className="eyebrow">Above / Below Surface · Therwilerstrasse</p>
              <h2>Where rain goes on a sponge-city street</h2>
            </>
          )}
        </div>
        <div className="surface__actions">
          <div className="segmented" role="tablist" aria-label="Section view">
            {(['above', 'both', 'below'] as Mode[]).map((m) => (
              <button key={m} role="tab" aria-selected={mode === m} className={mode === m ? 'on' : ''} onClick={() => setMode(m)}>
                {m === 'above' ? 'Above' : m === 'below' ? 'Below' : 'Both'}
              </button>
            ))}
          </div>
          <ThemeToggle />
          <button className="icon-btn" onClick={onClose} aria-label="Close section">
            <svg viewBox="0 0 24 24" width="16" height="16"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          </button>
        </div>
      </header>

      {/* controls: primary (left) and compact secondary (right) */}
      {(
        <div className="sx-controls">
          <div className="sx-primary">
            {journeyOn ? (
              <>
                {!reduced && (
                  <button className="sx-btn" onClick={togglePause}>
                    {journey === 'paused' ? <Play /> : <Pause />}
                    {journey === 'paused' ? 'Resume' : 'Pause'}
                  </button>
                )}
                <button className="sx-btn" onClick={skip}>
                  {reduced ? 'Next step' : 'Skip'} <Chevron />
                </button>
                <button className="sx-btn" onClick={startJourney}>
                  <Replay /> Replay
                </button>
                <button className="sx-btn sx-btn--quiet" onClick={endJourney}>End</button>
              </>
            ) : (
              <button className="cta cta--xs" onClick={startJourney}>
                <Drop /> {journey === 'done' ? 'Replay Journey' : 'Follow the Water'}
              </button>
            )}
            <button className={`sx-btn ${raining ? 'is-on' : ''}`} aria-pressed={raining} onClick={onRain}>
              <Drop /> {raining ? 'Stop inflow' : 'Stimulate water'}
            </button>
          </div>
          <div className="sx-secondary">
            <RainIntensity intensity={intensity} onIntensity={onIntensity} />
            <button className={`sx-chip ${flows ? 'is-on' : ''}`} aria-pressed={flows} onClick={onFlows}>Water flows on map</button>
            <button className="sx-chip" onClick={onCompare}>Compare before and after</button>
            {onUnderground && (
              <button className="sx-chip" onClick={onUnderground}>
                Underground layers in 3D
              </button>
            )}
            <button className="sx-chip" onClick={onClose}>Return to map</button>
          </div>
        </div>
      )}

      <div className="surface__canvas sx-canvas">
        {/* one short explanation at a time: journey step, or the selected layer */}
        {journeyOn && (
          <div className="sx-caption" aria-live="polite">
            <div className="sx-steps" aria-label={`Step ${step + 1} of ${JOURNEY_STEPS.length}`}>
              {JOURNEY_STEPS.map((_, i) => (
                <span key={i} className={i < step ? 'done' : i === step ? 'on' : ''} />
              ))}
            </div>
            <p key={step}>
              <b>{step + 1}</b> {JOURNEY_STEPS[step].text}
            </p>
          </div>
        )}
        {journey === 'done' && (
          <div className="sx-caption sx-caption--end" aria-live="polite">
            <p>You followed water from the street into the soil. Some water runs to the sewer, some is held in the soil, and some seeps deeper.</p>
            <div className="sx-end">
              <button className="sx-btn" onClick={startJourney}><Replay /> Replay Journey</button>
              {onUnderground && <button className="sx-btn" onClick={exploreLayers}>Explore Layers</button>}
              <button className="sx-btn" onClick={onClose}>Return to Street</button>
            </div>
          </div>
        )}

        <svg
          viewBox="0 0 1000 380"
          preserveAspectRatio="xMidYMid meet"
          className={`xsec mode-${mode} ${raining ? 'raining' : ''} ${activeLayer ? `has-focus focus-${activeLayer}` : ''} ${journeyOn ? `journey-on step-${step}` : ''}`}
          role="img"
          aria-label="Stylised street section: building, sealed street, planted infiltration depression with a tree, permeable parking paving, and the ground beneath"
        >
          <StreetDefs id="sx" />

          <DeepGround id="sx" />
          <Foundation id="sx" />
          <Drainage />
          <Substrate id="sx" />
          <RootZone id="sx" moistureRef={moistureRef} rootsRef={rootsRef} />

          {/* pores: water held for a while (driven by the simulation) */}
          <g ref={slotsRef} className="slots">
            {SLOTS.map((s, i) => (
              <circle key={i} cx={s.x} cy={s.y} r="1.2" opacity="0.12" />
            ))}
          </g>

          <PlantedDepression id="sx" wetRef={topsoilWetRef} />
          <StreetSurface id="sx"><SpongeEdge id="sx" /></StreetSurface>
          <AboveGround id="sx" dim={!showAbove} />

          {/* secondary cues (arrows): the particles carry the story */}
          <g className="cues" fill="none" strokeWidth="1.3" strokeDasharray="3 5" markerEnd="url(#sx-arr)">
            <path d={`M360 ${surfaceY(360) - 8} H${INLET_X - 30}`} />
            <path d={`M${PLANTED.x0 + 30} ${surfaceY(PLANTED.x0 + 30) + 4} L${PLANTED.x0 + 34} ${substrateTop(PLANTED.x0 + 34) + 16}`} />
            <path d={`M${INLET_X + 9} 200 V226`} className="cue-grey" />
          </g>

          {/* water particles (simulation) */}
          <g ref={particlesRef} className="particles" />

          {/* the followed raindrop */}
          <path ref={trailRef} className="hero-trail" d="" />
          <circle className="hero-slot" cx={HERO_SLOT.x} cy={HERO_SLOT.y} r="16" />
          <circle className="hero-root" cx={HERO_ROOT[0]} cy={HERO_ROOT[1]} r="7" />
          <g ref={heroRef} className="hero" opacity="0">
            <circle r="11" className="hero-glow" />
            <circle r="4.2" className="hero-dot" />
          </g>

          {/* covers the ground in "Above" mode */}
          <rect className={`below-cover ${showBelow ? 'revealed' : ''}`} x="0" y="177" width="1000" height="270" />
          <line x1="0" y1="176.5" x2="1000" y2="176.5" stroke="#8fa3c4" strokeOpacity="0.25" strokeDasharray="2 4" />

          {/* the map connection: the drop followed on Therwilerstrasse arrives in this planted area */}
          {fromStreet && (
            <g className="from-street" aria-hidden="true">
              <ellipse cx={PLANTED.low} cy={surfaceY(PLANTED.low) - 2} rx="92" ry="12" />
            </g>
          )}

          {/* a few quiet labels; the selected layer's label is emphasised */}
          <g className="labels">
            <text className="lbl key" data-for="surface" x="330" y="160">Sealed street</text>
            <text className="lbl key" data-for="planted" x={PLANTED.x0 - 70} y="150">Planted depression</text>
            <text className="lbl" data-for="foundation" x="200" y="216">Road foundation</text>
            <text className="lbl key" data-for="substrate" x={SUBSTRATE.x1 - 6} y="236" textAnchor="end">Tree substrate</text>
            <text className="lbl" data-for="rootzone" x={ROOTZONE.cx + ROOTZONE.rx - 4} y={ROOTZONE.cy + ROOTZONE.ry + 16} textAnchor="end">Root zone</text>
            <text className="lbl" data-for="deep" x="24" y="366">Deeper ground</text>
            <text className="lbl lbl--uncertain" x={SEEPAGE[SEEPAGE.length - 1][0] + 14} y={SEEPAGE[SEEPAGE.length - 1][1] + 30} textAnchor="end">Deeper seepage: uncertain</text>
            <text className="lbl key" data-for="surface" x={PAVERS.x1 - 6} y="160" textAnchor="end">Permeable paving</text>
            <text className="lbl lbl--grey" x={SEWER.x - 40} y={SEWER.y + 38}>Existing sewer</text>
          </g>
        </svg>
      </div>

      <footer className="surface__foot">
        {(
          <>
            <span className="legend-dot cyan" /> Surface runoff
            <span className="legend-dot blue" /> Water in the soil
            <span className="legend-dot green" /> Root uptake
            <span className="legend-dot grey" /> To the sewer
            <span className="badge-illustrative">Illustrative</span>
            <span className="disclaimer">
              {SECTION_DISCLAIMER}
              {intensity === 2 && ' Heavy inflow increases the amount of water shown in the illustration.'}
            </span>
          </>
        )}
      </footer>
    </section>
  );
}

/* small inline icons */
const icon = (d: string) =>
  function SxIcon() {
    return (
      <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
        <path d={d} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  };
const Pause = icon('M9 6v12M15 6v12');
const Play = icon('M8 5l11 7-11 7z');
const Chevron = icon('M10 6l6 6-6 6');
const Replay = icon('M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4');
const Drop = icon('M12 3.5c3.6 4.4 6 7.6 6 10.6a6 6 0 0 1-12 0c0-3 2.4-6.2 6-10.6Z');
