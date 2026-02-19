# Product Requirements Document: Project Trace

**Version:** 1.0  
**Last Updated:** February 13, 2026  
**Document Type:** Technical PRD for Development  
**Target Platforms:** Desktop (Windows, macOS, Linux), Mobile (iOS, Android)

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Product Vision & Core Principles](#product-vision--core-principles)
3. [Technical Architecture Overview](#technical-architecture-overview)
4. [Functional Requirements](#functional-requirements)
5. [User Experience & Interactions](#user-experience--interactions)
6. [Data Models & State Management](#data-models--state-management)
7. [API & Sync Specifications](#api--sync-specifications)
8. [Performance & Technical Constraints](#performance--technical-constraints)
9. [Implementation Roadmap](#implementation-roadmap)
10. [Platform-Specific Requirements](#platform-specific-requirements)

---

## 1. Executive Summary

### 1.1 Product Overview

**Trace** is a skeuomorphic digital productivity tool that bridges the gap between physical desk habits and digital workflows. It manifests as a persistent, tactile sticky note on the user's desktop that synchronizes seamlessly across all devices.

**Core Value Proposition:**
- Not just another to-do list — a high-fidelity digital object designed for professionals who crave the "physical" feel in their software
- Always visible, never intrusive
- Satisfying micro-interactions that make task completion addictive
- True multi-device continuity

### 1.2 Target Users

- **Primary:** Knowledge workers, designers, developers, and creative professionals who value aesthetic software experiences
- **Secondary:** Anyone transitioning from physical sticky notes to digital workflows
- **User Pain Points Addressed:**
  - Digital to-do apps feel sterile and forgettable
  - Context switching between productivity tools breaks flow
  - Lack of satisfying feedback for task completion
  - Poor synchronization between work and personal contexts

### 1.3 Success Metrics

- Daily Active Usage: >80% of installed users
- Task Completion Rate: Average 5+ tasks completed per day
- Retention: 60%+ 30-day retention
- Sync Success Rate: 99.5%+ synchronization without conflicts
- Performance: <100MB RAM, <1% CPU when idle

---

## 2. Product Vision & Core Principles

### 2.1 Design Philosophy

**Presence without Pressure**
- Always visible but non-intrusive
- Lightweight visual footprint
- No notifications, no guilt — just quiet availability

**Addictive Completion**
- "Juice" (satisfying micro-interactions) drives productivity
- Every action has tactile, visual, and auditory feedback
- Dopamine-optimized completion animations

**Universal Continuity**
- Seamless synchronization between dual accounts (Work/Personal)
- Context-aware device switching
- Zero-friction cross-platform experience

### 2.2 Core Differentiators

1. **Skeuomorphic Authenticity** — Texture, lighting, and physics that feel real
2. **Desktop Persistence** — Lives on desktop layer, always accessible
3. **Dual Identity** — Separate Work/Personal contexts with visual distinction
4. **Completion Ritual** — Multi-sensory feedback loop for task completion

---

## 3. Technical Architecture Overview

### 3.1 Technology Stack Recommendations

#### Desktop Application
```
Framework: Electron or Tauri (Tauri preferred for performance)
- Tauri: Rust backend + Web frontend (smaller bundle, better performance)
- Electron: Node.js backend (larger ecosystem, easier development)

Frontend:
- React 18+ or Svelte (Svelte preferred for performance)
- Three.js or PixiJS for particle effects and animations
- Framer Motion or React Spring for UI animations
- Zustand or Jotai for state management

Desktop Integration:
- Windows: Win32 API for window positioning
- macOS: Cocoa API for desktop widget behavior
- Linux: X11/Wayland for desktop integration
```

#### Mobile Application
```
iOS: Swift + SwiftUI
- WidgetKit for home screen widget
- Core Animation for effects
- CloudKit or custom sync

Android: Kotlin + Jetpack Compose
- Jetpack Glance for widgets
- Material You design system integration
- WorkManager for background sync
```

#### Backend Services
```
Sync Engine: Firebase Realtime Database or Supabase
- Real-time WebSocket connections
- Offline-first architecture with conflict resolution
- Multi-device presence detection

Alternative: Self-hosted option with PostgreSQL + WebSockets

Authentication: Auth0, Supabase Auth, or Firebase Auth
- OAuth for social login
- Dual account management

Storage: 
- User data: Firestore/Supabase (document-based)
- Media assets: CDN (Cloudflare, AWS S3)
```

### 3.2 Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                     TRACE ARCHITECTURE                       │
└─────────────────────────────────────────────────────────────┘

┌──────────────┐         ┌──────────────┐         ┌──────────────┐
│   Desktop    │◄───────►│  Sync Engine │◄───────►│    Mobile    │
│  (Electron)  │         │  (Firebase/  │         │   (Native)   │
│              │         │   Supabase)  │         │              │
└──────────────┘         └──────────────┘         └──────────────┘
       │                        │                         │
       │                        │                         │
       ▼                        ▼                         ▼
┌──────────────┐         ┌──────────────┐         ┌──────────────┐
│ Local Store  │         │   Database   │         │ Local Store  │
│  (IndexedDB) │         │ (Firestore)  │         │  (CoreData/  │
│              │         │              │         │   Room DB)   │
└──────────────┘         └──────────────┘         └──────────────┘
```

### 3.3 Data Flow

```
User Action → UI Update (Optimistic) → Local State Update → 
Sync to Backend (debounced) → Broadcast to Other Devices → 
Conflict Resolution (if needed) → UI Reconciliation
```

---

## 4. Functional Requirements

### 4.1 Desktop "Surface" (P0 - Critical)

#### 4.1.1 Always-on-Desktop Widget
**Requirement:** Trace behaves as a native desktop widget, pinned to the desktop layer

**Technical Implementation:**
- **Windows:** 
  - Use `SetWindowPos` with `HWND_BOTTOM` to place behind desktop icons
  - Register as desktop toolbar or use DWM (Desktop Window Manager) APIs
  - Window style: `WS_EX_NOACTIVATE` to prevent focus stealing
  
- **macOS:**
  - Use `NSWindow` with `.canJoinAllSpaces` and custom window level
  - Register as desktop widget using Mission Control API
  - Hugging mode: stays visible across all Spaces
  
- **Linux:**
  - X11: `_NET_WM_WINDOW_TYPE_DESKTOP` property
  - Wayland: Layer Shell protocol for persistent widgets

**User Stories:**
- As a user, I can see Trace on my desktop at all times without it blocking other windows
- As a user, I can dismiss Trace temporarily with a keyboard shortcut (Cmd/Ctrl+Shift+T)
- As a user, Trace reappears on the desktop layer after system restart

**Acceptance Criteria:**
- [ ] Widget persists across desktop workspace/space changes
- [ ] Does not interfere with drag-and-drop operations to desktop
- [ ] Keyboard shortcut (Cmd/Ctrl+Shift+T) toggles visibility
- [ ] Position persists across application restarts
- [ ] Widget appears on all virtual desktops/spaces by default

#### 4.1.2 Magnetic Stacking
**Requirement:** Notes can be dragged near one another to "snap" into a stack

**Technical Implementation:**
```javascript
// Pseudo-code for magnetic snapping
const SNAP_THRESHOLD = 40; // pixels
const SNAP_ANIMATION_DURATION = 200; // ms

function handleNoteDrag(draggedNote, allNotes) {
  const nearbyNotes = allNotes.filter(note => 
    calculateDistance(draggedNote.position, note.position) < SNAP_THRESHOLD
  );
  
  if (nearbyNotes.length > 0) {
    const targetNote = findClosestNote(draggedNote, nearbyNotes);
    
    // Trigger magnetic snap animation
    animateSnap(draggedNote, targetNote.position, {
      duration: SNAP_ANIMATION_DURATION,
      easing: 'easeOutQuart',
      onComplete: () => createStack([targetNote, draggedNote])
    });
  }
}
```

**Stacking Behavior:**
- Stack offset: 4px horizontal, 6px vertical for visual depth
- Maximum stack depth: 10 notes (after which creates new stack)
- Stack order: Most recently added on top
- Visual indicator: Subtle shadow/thickness increase

**User Stories:**
- As a user, I can drag one note near another to automatically stack them
- As a user, I feel a subtle "magnetic pull" when notes are close enough to stack
- As a user, I can see visual feedback (glow/highlight) before the snap occurs

**Acceptance Criteria:**
- [ ] Notes snap together when within 40px of each other
- [ ] Snap animation takes 200ms with ease-out curve
- [ ] Stacked notes show visual depth (offset shadows)
- [ ] Maximum 10 notes per stack before creating new stack
- [ ] Undo (Cmd/Ctrl+Z) separates last stacked note

#### 4.1.3 Fan Toggle
**Requirement:** Single click expands stack to view all notes; second click collapses

**Technical Implementation:**
```javascript
// Fan expansion calculation
const FAN_ANGLE = 15; // degrees between notes
const FAN_RADIUS = 200; // pixels from center

function calculateFanPositions(stackedNotes) {
  const centerNote = stackedNotes[0];
  const centerX = centerNote.x;
  const centerY = centerNote.y;
  
  return stackedNotes.map((note, index) => {
    const angle = (index - stackedNotes.length / 2) * FAN_ANGLE;
    return {
      x: centerX + Math.cos(angle * Math.PI / 180) * FAN_RADIUS,
      y: centerY + Math.sin(angle * Math.PI / 180) * FAN_RADIUS,
      rotation: angle
    };
  });
}
```

**Animation Timing:**
- Expansion: 300ms with anticipation (slight pull-back before expanding)
- Collapse: 250ms with bounce ease-in
- Stagger: 30ms delay between each note in sequence

**User Stories:**
- As a user, I can click a stack once to fan out all notes for quick viewing
- As a user, I can click again to collapse notes back into a neat stack
- As a user, I can still interact with individual notes while fanned out

**Acceptance Criteria:**
- [ ] Single click on stack triggers fan animation
- [ ] Notes arrange in arc pattern with 15° spacing
- [ ] Second click collapses back to stacked position
- [ ] Can drag individual notes from fanned state
- [ ] Clicking individual fanned note brings it to front
- [ ] Fan respects screen boundaries (adjusts arc if near edge)

#### 4.1.4 Archive Box
**Requirement:** Closing a note triggers "crumple and roll" animation into searchable archive

**Technical Implementation:**
```javascript
// Crumple animation sequence
const CRUMPLE_STAGES = [
  { scale: 1.0, rotation: 0, skew: 0 },
  { scale: 0.9, rotation: 5, skew: -3 },
  { scale: 0.7, rotation: -8, skew: 5 },
  { scale: 0.5, rotation: 12, skew: -8 },
  { scale: 0.3, rotation: -15, skew: 10 },
  { scale: 0.1, rotation: 20, skew: -15, opacity: 0.5 }
];

function animateCrumpleAndArchive(note) {
  // Phase 1: Crumple (400ms)
  animateSequence(note, CRUMPLE_STAGES, { duration: 400 });
  
  // Phase 2: Roll to archive box (300ms)
  setTimeout(() => {
    const archiveBoxPosition = getArchiveBoxPosition();
    animateToPosition(note, archiveBoxPosition, {
      duration: 300,
      easing: 'easeInQuart',
      onComplete: () => {
        moveToArchive(note);
        playSound('paper_crumple.mp3');
      }
    });
  }, 400);
}
```

**Archive Box Properties:**
- Location: Bottom-right corner of screen (customizable)
- Visual: Translucent container with depth
- Capacity indicator: Shows count of archived notes
- Quick access: Click to open archive view

**Archive View:**
- Calendar interface showing notes by date
- Search functionality with text + date filters
- Restore button on each archived note
- Bulk operations: Delete, restore multiple notes

**User Stories:**
- As a user, I can close/archive a note by clicking the X button
- As a user, I see a satisfying crumple animation when archiving
- As a user, I can access archived notes through a calendar-based interface
- As a user, I can search archived notes by content or date
- As a user, I can restore archived notes to active desktop

**Acceptance Criteria:**
- [ ] X button triggers 700ms crumple + roll animation
- [ ] Note moves to archive box location before disappearing
- [ ] Archive box shows count badge
- [ ] Archive view displays notes organized by date
- [ ] Search works across all archived note content
- [ ] Restore returns note to last known position
- [ ] Archive persists across app restarts

---

### 4.2 Visuals & Skeuomorphism (P0 - Critical)

#### 4.2.1 Texture Engine
**Requirement:** Users can toggle between various paper grain textures

**Available Textures:**
1. **Matte** (Default)
   - Smooth, clean finish
   - Subtle grain overlay (opacity: 8%)
   - Hex: `#FFFEF0` base color

2. **Neon**
   - High saturation, modern aesthetic
   - Available colors: Pink (#FF006E), Cyan (#00F5FF), Yellow (#FFD60A)
   - Slight glossy effect (specular highlight)

3. **Recycled**
   - Visible paper fibers
   - Slight color variation (grunge texture)
   - Hex: `#F5F1E8` base with brown flecks

4. **Vellum**
   - Translucent appearance (opacity: 85%)
   - Smooth texture with subtle highlights
   - Hex: `#FFFFF0` with transparency

**Technical Implementation:**
```javascript
// Texture system using CSS + Canvas
const textures = {
  matte: {
    background: '#FFFEF0',
    overlay: 'url(/textures/paper-grain.png)',
    overlayOpacity: 0.08,
    filter: 'none'
  },
  neon: {
    background: 'linear-gradient(135deg, #FF006E 0%, #FF4D94 100%)',
    overlay: 'url(/textures/glossy.png)',
    overlayOpacity: 0.15,
    filter: 'saturate(1.3) brightness(1.1)'
  },
  recycled: {
    background: '#F5F1E8',
    overlay: 'url(/textures/recycled-fibers.png)',
    overlayOpacity: 0.12,
    filter: 'contrast(0.95)'
  },
  vellum: {
    background: '#FFFFF0',
    overlay: 'url(/textures/smooth-paper.png)',
    overlayOpacity: 0.05,
    filter: 'opacity(0.85) blur(0.3px)'
  }
};
```

**User Stories:**
- As a user, I can change paper texture from settings menu
- As a user, I can assign different textures to Work vs Personal accounts
- As a user, texture changes apply immediately without restart

**Acceptance Criteria:**
- [ ] 4 texture options available: Matte, Neon, Recycled, Vellum
- [ ] Texture applied to entire note surface
- [ ] Texture persists across app restarts
- [ ] Different textures can be set per account (Work/Personal)
- [ ] Texture change animates smoothly (500ms fade)

#### 4.2.2 Dynamic Lighting
**Requirement:** Notes cast subtle drop shadow that shifts based on screen position

**Technical Implementation:**
```javascript
// Dynamic shadow calculation based on cursor proximity
function calculateDynamicShadow(notePosition, cursorPosition) {
  const dx = cursorPosition.x - notePosition.x;
  const dy = cursorPosition.y - notePosition.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  
  // Shadow moves opposite to cursor (simulates light source from cursor)
  const shadowX = -(dx / distance) * 2;
  const shadowY = -(dy / distance) * 3;
  const shadowBlur = Math.max(8, 20 - (distance / 50));
  
  return {
    offsetX: shadowX,
    offsetY: shadowY,
    blur: shadowBlur,
    color: 'rgba(0, 0, 0, 0.15)'
  };
}

// Apply shadow with smooth transitions
element.style.boxShadow = `${shadowX}px ${shadowY}px ${shadowBlur}px rgba(0, 0, 0, 0.15)`;
element.style.transition = 'box-shadow 0.1s ease-out';
```

**Shadow Behavior:**
- **Idle state:** Default shadow (2px 3px 12px rgba(0,0,0,0.12))
- **Hover state:** Shadow intensifies (3px 5px 18px rgba(0,0,0,0.18))
- **Dragging:** Shadow expands (6px 10px 30px rgba(0,0,0,0.25))
- **Cursor proximity:** Shadow direction shifts away from cursor

**Performance Optimization:**
- Update shadow max 30fps (throttled)
- Use CSS `will-change: box-shadow` for GPU acceleration
- Disable dynamic lighting on low-power mode

**User Stories:**
- As a user, I see subtle shadow changes as I move my cursor near notes
- As a user, I feel depth when dragging notes (shadow grows)
- As a user, lighting feels natural and enhances realism

**Acceptance Criteria:**
- [ ] Shadow updates smoothly as cursor moves nearby
- [ ] Shadow direction shifts away from cursor position
- [ ] Dragged notes have deeper shadows
- [ ] Performance remains smooth (>60fps on modern hardware)
- [ ] Option to disable dynamic lighting in settings

#### 4.2.3 Skeuomorphic Ink
**Requirement:** Text rendered in "hand-inked" style with realistic ballpoint strike animation

**Technical Implementation:**
```css
/* Hand-inked text styling */
.trace-note-text {
  font-family: 'Caveat', 'Patrick Hand', cursive;
  font-size: 16px;
  color: #1a1a1a;
  letter-spacing: 0.3px;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  
  /* Subtle ink variation using text-shadow */
  text-shadow: 
    0.2px 0.2px 0.3px rgba(0, 0, 0, 0.05),
    -0.1px -0.1px 0.2px rgba(0, 0, 0, 0.03);
}

/* Strikethrough animation for completed tasks */
@keyframes strike-through {
  0% {
    width: 0%;
    opacity: 0;
  }
  100% {
    width: 100%;
    opacity: 1;
  }
}

.task-completed {
  position: relative;
}

.task-completed::after {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  height: 2px;
  background: linear-gradient(90deg, 
    rgba(26, 26, 26, 0.6) 0%, 
    rgba(26, 26, 26, 0.8) 50%, 
    rgba(26, 26, 26, 0.6) 100%);
  animation: strike-through 0.3s ease-out forwards;
  transform-origin: left center;
}
```

**Ballpoint Strike Animation:**
- Duration: 300ms
- Easing: ease-out with slight wobble
- Ink bleeding effect: 2px blur at endpoint
- Particle burst: 8-12 "paper dust" particles on completion

**Font Options:**
- Primary: Caveat (Google Fonts)
- Fallback: Patrick Hand, Comic Neue, system cursive
- Must support: Latin, Extended Latin, basic symbols

**User Stories:**
- As a user, my text looks like it's written with a pen
- As a user, completing a task shows a realistic pen strike-through
- As a user, the handwritten feel makes the app more personal

**Acceptance Criteria:**
- [ ] Text uses handwriting-style font (Caveat or similar)
- [ ] Font loads quickly (<500ms) or falls back gracefully
- [ ] Strike-through animation plays on task completion
- [ ] Strike-through line has realistic ink texture
- [ ] Particle effect plays with strike-through
- [ ] Completed tasks remain readable (not fully obscured)

---

### 4.3 The Infinite Pad - Calendar Logic (P1 - High Priority)

#### 4.3.1 Daily Reset
**Requirement:** Every 24 hours, top sheet "peels" away to reveal fresh daily list

**Technical Implementation:**
```javascript
// Daily reset scheduler
class DailyResetManager {
  constructor() {
    this.resetTime = '00:00'; // Midnight local time
    this.scheduleNextReset();
  }
  
  scheduleNextReset() {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    
    const msUntilReset = tomorrow - now;
    
    setTimeout(() => {
      this.performDailyReset();
      this.scheduleNextReset(); // Schedule next day
    }, msUntilReset);
  }
  
  async performDailyReset() {
    // 1. Archive yesterday's completed tasks
    const completedTasks = await getCompletedTasks(today);
    await archiveTasks(completedTasks);
    
    // 2. Roll over incomplete tasks
    const incompleteTasks = await getIncompleteTasks(today);
    await migrateTasks(incompleteTasks, tomorrow);
    
    // 3. Trigger peel animation
    await animatePeelTransition();
    
    // 4. Show fresh page
    await showFreshPage(tomorrow);
  }
  
  animatePeelTransition() {
    // Page curl effect using CSS transforms
    return new Promise(resolve => {
      const oldPage = document.querySelector('.current-page');
      oldPage.style.animation = 'page-peel 1.2s ease-in-out';
      
      setTimeout(() => {
        oldPage.remove();
        resolve();
      }, 1200);
    });
  }
}
```

**Peel Animation Details:**
- Duration: 1.2 seconds
- Curl effect using perspective transform
- Reveals new page underneath during curl
- Sound effect: Paper rustling (subtle)

**Reset Behavior:**
- **Completed tasks:** Automatically archived
- **Incomplete tasks:** User prompted to roll over or archive
- **User setting:** Auto-rollover ON/OFF toggle

**User Stories:**
- As a user, I wake up to a fresh page every day at midnight
- As a user, my incomplete tasks are offered to roll over to today
- As a user, I can watch yesterday's page peel away as a new day begins
- As a user, I can disable auto-reset and manually trigger it

**Acceptance Criteria:**
- [ ] Reset occurs at midnight local time
- [ ] Peel animation plays during transition
- [ ] Completed tasks archived automatically
- [ ] Incomplete tasks prompt for rollover
- [ ] User can configure reset time in settings
- [ ] User can disable auto-reset feature
- [ ] Manual reset button available in settings

#### 4.3.2 Manual Retrieval
**Requirement:** Users can "peel back" corner to view previous days or drag tasks forward

**Technical Implementation:**
```javascript
// Corner peel interaction
class CornerPeelGesture {
  constructor(noteElement) {
    this.corner = noteElement.querySelector('.corner-peel');
    this.peelThreshold = 50; // pixels
    this.attachListeners();
  }
  
  attachListeners() {
    this.corner.addEventListener('mousedown', this.startPeel);
    this.corner.addEventListener('touchstart', this.startPeel);
  }
  
  startPeel(e) {
    const startX = e.clientX || e.touches[0].clientX;
    const startY = e.clientY || e.touches[0].clientY;
    
    document.addEventListener('mousemove', handlePeelDrag);
    document.addEventListener('touchmove', handlePeelDrag);
    
    const handlePeelDrag = (e) => {
      const currentX = e.clientX || e.touches[0].clientX;
      const currentY = e.clientY || e.touches[0].clientY;
      
      const peelAmount = Math.sqrt(
        Math.pow(currentX - startX, 2) + 
        Math.pow(currentY - startY, 2)
      );
      
      if (peelAmount > this.peelThreshold) {
        this.revealPreviousPage();
      }
      
      // Update visual curl effect based on drag distance
      this.updateCurlTransform(peelAmount);
    };
  }
  
  revealPreviousPage() {
    // Show calendar picker to select previous date
    showCalendarView({
      onSelectDate: (selectedDate) => {
        loadPageForDate(selectedDate);
      }
    });
  }
}
```

**Corner Interaction:**
- Visual: Subtle dog-ear fold on top-right corner
- Hover state: Corner lifts slightly (3D transform)
- Drag gesture: Pulling corner >50px reveals calendar
- Touch support: Long-press on corner activates peel

**Calendar View:**
- Grid layout with dates
- Dates with tasks highlighted
- Task count badge on each date
- Swipe navigation between months

**Task Migration:**
- Drag task from previous day into current page
- Task copies to today, remains in archive
- Visual feedback: Task card follows cursor

**User Stories:**
- As a user, I can peel back the corner to access previous days
- As a user, I can select any past date from a calendar view
- As a user, I can drag tasks from previous days into today
- As a user, I can see which past dates have tasks (highlighted)

**Acceptance Criteria:**
- [ ] Top-right corner has visible dog-ear fold
- [ ] Dragging corner >50px opens calendar view
- [ ] Calendar shows dates with task indicators
- [ ] Can navigate months in calendar view
- [ ] Can select date to view that day's page
- [ ] Can drag tasks from past days to current day
- [ ] Dragged tasks maintain all properties (text, completion state)

---

## 5. User Experience & Interactions

### 5.1 The Completion Interaction (P0 - Critical)

#### 5.1.1 Visual Feedback
**Requirement:** Crisp animated ink strike-through with paper dust particle burst

**Particle System:**
```javascript
// Paper dust particle effect
class PaperDustEffect {
  constructor(originX, originY) {
    this.particles = [];
    this.particleCount = 12;
    this.generateParticles(originX, originY);
  }
  
  generateParticles(x, y) {
    for (let i = 0; i < this.particleCount; i++) {
      const angle = (Math.PI * 2 / this.particleCount) * i;
      const velocity = 2 + Math.random() * 2;
      
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity - 1, // Slight upward bias
        size: 2 + Math.random() * 3,
        opacity: 0.6,
        life: 1.0,
        decay: 0.02 + Math.random() * 0.01
      });
    }
  }
  
  animate() {
    this.particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08; // Gravity
      p.life -= p.decay;
      p.opacity = p.life * 0.6;
    });
    
    this.particles = this.particles.filter(p => p.life > 0);
    
    if (this.particles.length > 0) {
      requestAnimationFrame(() => this.animate());
    }
  }
  
  render(ctx) {
    this.particles.forEach(p => {
      ctx.fillStyle = `rgba(200, 200, 200, ${p.opacity})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}
```

**Strike-Through Properties:**
- Line thickness: 2px
- Color: rgba(26, 26, 26, 0.7)
- Draw speed: 0.3s for average task text length
- Endpoint: Slight overshoot (5px past text)
- Ink bleeding: 2px blur at endpoint

**User Stories:**
- As a user, checking off a task feels satisfying
- As a user, I see a realistic pen stroke cross out the task
- As a user, I see a burst of "paper dust" particles
- As a user, the animation makes me want to complete more tasks

**Acceptance Criteria:**
- [ ] Strike-through animates across text in 300ms
- [ ] Line has realistic ink texture and slight wobble
- [ ] 12 particles burst from center of text
- [ ] Particles have physics (gravity, velocity decay)
- [ ] Animation can be disabled in settings for performance
- [ ] Multiple rapid completions don't cause lag

#### 5.1.2 Audio Feedback
**Requirement:** Scritch-scritch scribble sound + soft metallic tink

**Audio Implementation:**
```javascript
// Audio feedback system
class TaskCompletionAudio {
  constructor() {
    this.sounds = {
      scribble: new Audio('/sounds/pen-scribble.mp3'),
      tink: new Audio('/sounds/metallic-tink.mp3')
    };
    
    // Preload and prepare audio
    Object.values(this.sounds).forEach(sound => {
      sound.preload = 'auto';
      sound.volume = 0.3; // Subtle volume
    });
  }
  
  play() {
    // Play scribble immediately
    const scribble = this.sounds.scribble.cloneNode();
    scribble.play();
    
    // Play tink after 250ms (during end of animation)
    setTimeout(() => {
      const tink = this.sounds.tink.cloneNode();
      tink.play();
    }, 250);
  }
}
```

**Sound Specifications:**
- **Scribble sound:**
  - Duration: 300ms
  - Pitch: High frequency (3-6kHz)
  - Volume: 30% of max
  - Format: MP3 (fallback: OGG)
  - File size: <20KB
  
- **Tink sound:**
  - Duration: 150ms
  - Pitch: Metallic resonance (2kHz)
  - Volume: 25% of max
  - Slight reverb tail
  - File size: <15KB

**User Preferences:**
- Volume slider (0-100%)
- Mute toggle
- Sound preview in settings

**User Stories:**
- As a user, I hear a satisfying pen stroke sound when completing tasks
- As a user, I hear a subtle "ding" at the end of the animation
- As a user, I can adjust or mute sounds in settings

**Acceptance Criteria:**
- [ ] Scribble sound plays at start of strike-through
- [ ] Tink sound plays 250ms after scribble
- [ ] Sounds are subtle and not jarring
- [ ] Volume adjustable in settings (0-100%)
- [ ] Mute toggle available
- [ ] Sounds work on all platforms (desktop + mobile)
- [ ] Audio files are small (<35KB total)

#### 5.1.3 Motivational Feedback
**Requirement:** Completing entire list triggers shimmer effect across note surface

**Shimmer Implementation:**
```javascript
// List completion celebration
class ListCompletionEffect {
  trigger(noteElement) {
    // Check if all tasks completed
    const tasks = noteElement.querySelectorAll('.task');
    const completedTasks = noteElement.querySelectorAll('.task-completed');
    
    if (tasks.length > 0 && tasks.length === completedTasks.length) {
      this.playShimmerEffect(noteElement);
      this.playSuccessSound();
      this.recordCompletion();
    }
  }
  
  playShimmerEffect(element) {
    // Create shimmer overlay
    const shimmer = document.createElement('div');
    shimmer.className = 'shimmer-overlay';
    element.appendChild(shimmer);
    
    // Animate shimmer sweep
    shimmer.style.animation = 'shimmer-sweep 1.5s ease-out forwards';
    
    // Remove after animation
    setTimeout(() => shimmer.remove(), 1500);
  }
}
```

**Shimmer Animation:**
```css
@keyframes shimmer-sweep {
  0% {
    background: linear-gradient(
      90deg,
      transparent 0%,
      rgba(255, 255, 255, 0) 40%,
      rgba(255, 255, 255, 0.5) 50%,
      rgba(255, 255, 255, 0) 60%,
      transparent 100%
    );
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(200%);
  }
}
```

**Additional Completion Rewards:**
- Haptic feedback (mobile)
- Completion streak counter
- Daily completion stats
- Achievement badges (5 days, 30 days, etc.)

**User Stories:**
- As a user, completing all tasks feels like a major accomplishment
- As a user, I see a beautiful shimmer effect sweep across the note
- As a user, I'm motivated to complete all tasks to see the effect
- As a user, I can track my completion streaks

**Acceptance Criteria:**
- [ ] Shimmer plays only when ALL tasks completed
- [ ] Shimmer sweeps across note surface in 1.5s
- [ ] Special success sound plays (different from single task)
- [ ] Completion recorded in user stats
- [ ] Streak counter increments
- [ ] Achievement notification for milestones (5, 10, 30 days)

---

### 5.2 Sync & Account Management (P0 - Critical)

#### 5.2.1 Dual-Identity System
**Requirement:** Users can switch between "Work" and "Personal" accounts with visual distinction

**Account Structure:**
```javascript
// User account data model
interface TraceAccount {
  id: string;
  name: 'Work' | 'Personal';
  userId: string;
  texture: 'matte' | 'neon' | 'recycled' | 'vellum';
  textureColor?: string; // For Neon texture
  syncEnabled: boolean;
  notes: Note[];
  preferences: {
    autoRollover: boolean;
    resetTime: string;
    soundVolume: number;
    dynamicLighting: boolean;
  };
}

// Account switcher
class AccountManager {
  constructor() {
    this.activeAccount = null;
    this.accounts = new Map();
  }
  
  async switchAccount(accountName) {
    // Save current account state
    await this.syncCurrentAccount();
    
    // Load target account
    this.activeAccount = this.accounts.get(accountName);
    await this.loadAccountData(this.activeAccount);
    
    // Update UI
    this.updateUIForAccount(this.activeAccount);
  }
  
  updateUIForAccount(account) {
    // Apply texture
    applyTexture(account.texture, account.textureColor);
    
    // Load notes
    renderNotes(account.notes);
    
    // Apply preferences
    applyPreferences(account.preferences);
  }
}
```

**Visual Distinction:**
- **Work Account:**
  - Default texture: Matte (cream)
  - Suggested colors: Professional blues, grays
  - Icon: Briefcase
  
- **Personal Account:**
  - Default texture: Neon (pink)
  - Suggested colors: Vibrant, warm tones
  - Icon: Home

**Switching Mechanism:**
- Keyboard shortcut: Cmd/Ctrl+Shift+W (Work) / P (Personal)
- UI toggle: Dropdown in menu bar
- Switch animation: 500ms crossfade
- Auto-sync before switching

**User Stories:**
- As a user, I can maintain separate Work and Personal task lists
- As a user, I can visually distinguish accounts by texture/color
- As a user, I can quickly switch between accounts with keyboard shortcut
- As a user, both accounts sync independently

**Acceptance Criteria:**
- [ ] Two accounts: Work and Personal
- [ ] Each account has independent texture settings
- [ ] Keyboard shortcuts: Cmd/Ctrl+Shift+W / P to switch
- [ ] Visual indicator shows active account
- [ ] Switching auto-saves current account before loading new one
- [ ] Notes don't mix between accounts
- [ ] Each account syncs to separate data partition

#### 5.2.2 Mobile Widget
**Requirement:** Dedicated iOS/Android widget reflecting active desktop note in real-time

**iOS Widget (WidgetKit):**
```swift
// iOS Home Screen Widget
struct TraceWidget: Widget {
    let kind: String = "TraceWidget"
    
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: Provider()) { entry in
            TraceWidgetView(entry: entry)
        }
        .configurationDisplayName("Trace")
        .description("Your active tasks at a glance")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
    }
}

struct TraceWidgetView: View {
    var entry: Provider.Entry
    
    var body: some View {
        ZStack {
            // Paper texture background
            Image("paper-texture")
                .resizable()
                .opacity(0.8)
            
            VStack(alignment: .leading, spacing: 8) {
                // Account indicator
                HStack {
                    Image(systemName: entry.account == .work ? "briefcase" : "house")
                    Text(entry.account.rawValue)
                        .font(.caption)
                }
                
                // Task list (top 5)
                ForEach(entry.tasks.prefix(5)) { task in
                    HStack {
                        Image(systemName: task.completed ? "checkmark.circle.fill" : "circle")
                        Text(task.title)
                            .font(.system(.body, design: .rounded))
                            .strikethrough(task.completed)
                    }
                }
                
                Spacer()
            }
            .padding()
        }
    }
}
```

**Android Widget (Jetpack Glance):**
```kotlin
// Android Home Screen Widget
class TraceWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        provideContent {
            TraceWidgetContent()
        }
    }
}

@Composable
fun TraceWidgetContent() {
    val tasks = currentState<List<Task>>()
    val account = currentState<Account>()
    
    Box(
        modifier = GlanceModifier
            .fillMaxSize()
            .background(ImageProvider(R.drawable.paper_texture))
            .padding(16.dp)
    ) {
        Column {
            // Account header
            Row(verticalAlignment = Alignment.CenterVertically) {
                Image(
                    provider = ImageProvider(
                        if (account == Account.Work) R.drawable.ic_work 
                        else R.drawable.ic_personal
                    ),
                    contentDescription = account.name
                )
                Text(account.name)
            }
            
            Spacer(modifier = GlanceModifier.height(12.dp))
            
            // Task list
            tasks.take(5).forEach { task ->
                TaskRow(task)
            }
        }
    }
}
```

**Widget Features:**
- **Small widget:** Shows task count + active account
- **Medium widget:** Shows top 5 tasks
- **Large widget:** Shows all current tasks + quick add button
- **Real-time sync:** Updates every 15 minutes or on manual refresh
- **Deep linking:** Tap task opens app to that note
- **Quick actions:** Complete task directly from widget (iOS)

**Widget Behavior:**
- Respects active account selection
- Shows only incomplete tasks by default
- Option to show completed tasks (setting)
- Offline mode: Shows last synced state

**User Stories:**
- As a user, I can see my active tasks on my phone home screen
- As a user, I can check off tasks from the widget (iOS)
- As a user, tapping a task opens the full app
- As a user, the widget updates when I add tasks on desktop

**Acceptance Criteria:**
- [ ] Widget available in 3 sizes (small, medium, large)
- [ ] Widget displays active account tasks
- [ ] Updates automatically every 15 minutes
- [ ] Manual refresh available (pull-to-refresh on iOS)
- [ ] Deep links to app work correctly
- [ ] iOS: Quick complete action available
- [ ] Android: Material You theming integration
- [ ] Offline: Shows last synced state with indicator

---

## 6. Data Models & State Management

### 6.1 Core Data Schemas

#### 6.1.1 Note Model
```typescript
interface Note {
  id: string;                    // UUID
  accountId: string;             // 'work' | 'personal'
  createdAt: Date;
  updatedAt: Date;
  position: {
    x: number;                   // Screen coordinates
    y: number;
    zIndex: number;              // Stacking order
  };
  content: {
    tasks: Task[];
    freeformText?: string;       // Optional note text
  };
  visual: {
    texture: TextureType;
    textureColor?: string;       // For Neon texture
    size: {
      width: number;             // Default: 300px
      height: number;            // Default: 400px
    };
  };
  stack?: {
    isStacked: boolean;
    stackId: string;
    stackOrder: number;          // Position in stack (0 = bottom)
  };
  archived: boolean;
  archivedAt?: Date;
}

type TextureType = 'matte' | 'neon' | 'recycled' | 'vellum';
```

#### 6.1.2 Task Model
```typescript
interface Task {
  id: string;                    // UUID
  noteId: string;
  text: string;
  completed: boolean;
  completedAt?: Date;
  createdAt: Date;
  order: number;                 // Position in task list
  migratedFrom?: {               // For rolled-over tasks
    date: Date;
    originalNoteId: string;
  };
}
```

#### 6.1.3 Account Model
```typescript
interface Account {
  id: string;
  userId: string;
  type: 'work' | 'personal';
  displayName: string;
  preferences: {
    texture: TextureType;
    textureColor?: string;
    autoRollover: boolean;
    dailyResetTime: string;      // HH:mm format
    soundEnabled: boolean;
    soundVolume: number;         // 0-100
    dynamicLighting: boolean;
    particleEffects: boolean;
  };
  syncSettings: {
    enabled: boolean;
    lastSyncAt?: Date;
    conflictResolution: 'local-wins' | 'remote-wins' | 'merge';
  };
  statistics: {
    totalTasksCompleted: number;
    currentStreak: number;
    longestStreak: number;
    lastCompletionDate?: Date;
  };
}
```

#### 6.1.4 Archive Model
```typescript
interface Archive {
  id: string;
  accountId: string;
  date: Date;                    // Date archived
  notes: Note[];                 // Archived notes for this date
  completionStats: {
    totalTasks: number;
    completedTasks: number;
    completionRate: number;      // Percentage
  };
}
```

### 6.2 State Management Architecture

**Desktop (React + Zustand):**
```typescript
// Global store
interface TraceStore {
  // Active session
  activeAccount: Account | null;
  notes: Note[];
  isOnline: boolean;
  isSyncing: boolean;
  
  // Actions
  addNote: (note: Note) => void;
  updateNote: (id: string, updates: Partial<Note>) => void;
  deleteNote: (id: string) => void;
  completeTask: (noteId: string, taskId: string) => void;
  switchAccount: (accountType: 'work' | 'personal') => void;
  
  // Sync
  syncToRemote: () => Promise<void>;
  syncFromRemote: () => Promise<void>;
  resolveConflict: (conflict: Conflict) => void;
}

// Create store
const useTraceStore = create<TraceStore>((set, get) => ({
  activeAccount: null,
  notes: [],
  isOnline: true,
  isSyncing: false,
  
  addNote: (note) => {
    set((state) => ({ notes: [...state.notes, note] }));
    get().syncToRemote();
  },
  
  updateNote: (id, updates) => {
    set((state) => ({
      notes: state.notes.map(n => 
        n.id === id ? { ...n, ...updates, updatedAt: new Date() } : n
      )
    }));
    get().syncToRemote();
  },
  
  // ... other actions
}));
```

### 6.3 Conflict Resolution Strategy

**Conflict Types:**
1. **Same-time edits:** Desktop and mobile edit same note simultaneously
2. **Offline changes:** Device comes online with stale data
3. **Account switch conflicts:** Changes made while switching accounts

**Resolution Approach:**
```javascript
class ConflictResolver {
  resolve(localVersion, remoteVersion, baseVersion) {
    // Three-way merge
    const conflicts = this.detectConflicts(localVersion, remoteVersion, baseVersion);
    
    if (conflicts.length === 0) {
      // No conflicts, simple merge
      return this.mergeNonConflicting(localVersion, remoteVersion);
    }
    
    // Conflict resolution strategies by field
    return {
      // Content: Last-write-wins based on updatedAt
      content: localVersion.updatedAt > remoteVersion.updatedAt 
        ? localVersion.content 
        : remoteVersion.content,
      
      // Position: Keep local (user's current view)
      position: localVersion.position,
      
      // Visual: Keep local (user's preference)
      visual: localVersion.visual,
      
      // Tasks: Merge task lists
      tasks: this.mergeTasks(localVersion.content.tasks, remoteVersion.content.tasks),
      
      // Metadata: Use newest
      updatedAt: new Date(),
      syncedAt: new Date()
    };
  }
  
  mergeTasks(localTasks, remoteTasks) {
    // Create union of tasks by ID
    const taskMap = new Map();
    
    // Add local tasks
    localTasks.forEach(task => taskMap.set(task.id, task));
    
    // Merge remote tasks
    remoteTasks.forEach(remoteTask => {
      const localTask = taskMap.get(remoteTask.id);
      
      if (!localTask) {
        // New remote task
        taskMap.set(remoteTask.id, remoteTask);
      } else if (remoteTask.updatedAt > localTask.updatedAt) {
        // Remote is newer
        taskMap.set(remoteTask.id, remoteTask);
      }
      // else: keep local (it's newer)
    });
    
    return Array.from(taskMap.values())
      .sort((a, b) => a.order - b.order);
  }
}
```

---

## 7. API & Sync Specifications

### 7.1 Backend API Endpoints

**Base URL:** `https://api.traceapp.io/v1`

#### Authentication
```
POST /auth/login
POST /auth/logout
POST /auth/refresh
GET  /auth/user
```

#### Notes
```
GET    /accounts/{accountId}/notes
POST   /accounts/{accountId}/notes
PUT    /accounts/{accountId}/notes/{noteId}
DELETE /accounts/{accountId}/notes/{noteId}
PATCH  /accounts/{accountId}/notes/{noteId}/position
```

#### Tasks
```
POST   /notes/{noteId}/tasks
PUT    /notes/{noteId}/tasks/{taskId}
DELETE /notes/{noteId}/tasks/{taskId}
PATCH  /notes/{noteId}/tasks/{taskId}/complete
```

#### Archive
```
GET    /accounts/{accountId}/archive
GET    /accounts/{accountId}/archive/{date}
POST   /accounts/{accountId}/archive
```

#### Sync
```
POST   /sync/push
GET    /sync/pull?since={timestamp}
GET    /sync/conflicts
POST   /sync/resolve
```

### 7.2 Real-Time Sync Protocol

**WebSocket Connection:**
```javascript
// Client-side sync manager
class SyncManager {
  constructor(accountId, authToken) {
    this.ws = new WebSocket(`wss://api.traceapp.io/v1/sync?account=${accountId}`);
    this.pendingChanges = [];
    this.setupHandlers();
  }
  
  setupHandlers() {
    this.ws.onopen = () => {
      console.log('Sync connected');
      this.authenticate();
      this.pushPendingChanges();
    };
    
    this.ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      this.handleSyncMessage(message);
    };
    
    this.ws.onerror = (error) => {
      console.error('Sync error:', error);
      this.fallbackToPolling();
    };
  }
  
  handleSyncMessage(message) {
    switch (message.type) {
      case 'NOTE_UPDATED':
        this.applyRemoteUpdate(message.data);
        break;
      case 'NOTE_DELETED':
        this.applyRemoteDeletion(message.data);
        break;
      case 'CONFLICT_DETECTED':
        this.handleConflict(message.data);
        break;
      case 'SYNC_ACK':
        this.clearPendingChange(message.changeId);
        break;
    }
  }
  
  pushChange(change) {
    if (this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({
        type: 'CHANGE',
        data: change,
        timestamp: Date.now()
      }));
    } else {
      this.pendingChanges.push(change);
    }
  }
}
```

**Sync Message Format:**
```typescript
interface SyncMessage {
  type: 'NOTE_UPDATED' | 'NOTE_DELETED' | 'TASK_COMPLETED' | 'CONFLICT_DETECTED' | 'SYNC_ACK';
  data: any;
  timestamp: number;
  deviceId: string;
  changeId: string;
}
```

### 7.3 Offline Sync Strategy

**Offline Queue:**
```javascript
class OfflineQueue {
  constructor() {
    this.queue = [];
    this.db = new LocalDatabase(); // IndexedDB wrapper
  }
  
  async enqueue(operation) {
    const queuedOp = {
      id: generateUUID(),
      operation: operation,
      timestamp: Date.now(),
      retries: 0,
      status: 'pending'
    };
    
    this.queue.push(queuedOp);
    await this.db.saveQueuedOperation(queuedOp);
  }
  
  async processQueue() {
    // Try to sync when back online
    const pendingOps = this.queue.filter(op => op.status === 'pending');
    
    for (const op of pendingOps) {
      try {
        await this.executeOperation(op);
        op.status = 'completed';
        await this.db.updateQueuedOperation(op);
      } catch (error) {
        op.retries++;
        if (op.retries > 3) {
          op.status = 'failed';
          this.handleFailedOperation(op);
        }
      }
    }
    
    // Clean up completed operations
    this.queue = this.queue.filter(op => op.status !== 'completed');
  }
}
```

**Conflict Detection:**
- Use vector clocks or logical timestamps
- Compare `updatedAt` timestamps
- Track last known server version
- Detect concurrent modifications

---

## 8. Performance & Technical Constraints

### 8.1 Performance Requirements

**Latency:**
- Sub-500ms state synchronization across devices
- <16ms frame time (60fps) for animations
- <100ms response to user interactions
- <3s initial app load time

**Resource Usage:**
- CPU: <1% when idle, <5% during active use
- RAM: <100MB total memory footprint
- Disk: <50MB app installation size
- Network: <1KB per sync operation (typical)

**Battery Impact (Mobile):**
- <2% battery drain per hour of passive use
- <5% battery drain per hour of active use
- Aggressive battery optimization on low battery

### 8.2 Technical Constraints

**Platform Support:**
- **Desktop:**
  - Windows 10/11 (64-bit)
  - macOS 12+ (Intel + Apple Silicon)
  - Linux (Ubuntu 20.04+, Fedora 35+)

- **Mobile:**
  - iOS 15+
  - Android 10+ (API 29+)

**Browser Engine (if using Electron/Tauri):**
- Chromium 120+ equivalent
- WebGL 2.0 support required
- Hardware acceleration enabled

**Network Requirements:**
- Minimum: 1 Mbps connection
- Optimal: 5+ Mbps connection
- Works offline with sync queue

**Storage Requirements:**
- Local database: IndexedDB (desktop), SQLite (mobile)
- Minimum 100MB free storage
- Unlimited notes (practical limit: ~10,000 per account)

### 8.3 Optimization Strategies

**Rendering Optimization:**
```javascript
// Virtual scrolling for large task lists
class VirtualTaskList {
  constructor(tasks, containerHeight) {
    this.tasks = tasks;
    this.containerHeight = containerHeight;
    this.itemHeight = 40;
    this.visibleCount = Math.ceil(containerHeight / this.itemHeight);
  }
  
  getVisibleTasks(scrollTop) {
    const startIndex = Math.floor(scrollTop / this.itemHeight);
    const endIndex = startIndex + this.visibleCount;
    return this.tasks.slice(startIndex, endIndex + 1);
  }
}

// Debounced sync to reduce network calls
const debouncedSync = debounce((changes) => {
  syncManager.pushChanges(changes);
}, 1000);

// Throttled animation updates
const throttledShadowUpdate = throttle((position) => {
  updateDynamicShadow(position);
}, 33); // ~30fps for shadow updates
```

**Memory Management:**
- Lazy load archived notes
- Unload off-screen note components
- Clear particle systems after animation completes
- Compress textures (use WebP format)
- Recycle DOM elements for task lists

**Network Optimization:**
- Batch sync operations (every 1-3 seconds)
- Compress payloads (gzip)
- Use delta updates (only changed fields)
- Implement exponential backoff for retries
- Cache static assets (textures, sounds) locally

---

## 9. Implementation Roadmap

### Phase 1: MVP (Weeks 1-4)

**Core Functionality:**
- [x] Basic note creation and editing
- [x] Single account support (Work or Personal)
- [x] Task list with completion
- [x] Desktop persistence
- [x] Local storage (IndexedDB)
- [x] Basic UI (no skeuomorphic effects)

**Deliverables:**
- Desktop app (Windows/macOS)
- Basic note CRUD operations
- Task completion tracking
- Local data persistence

### Phase 2: Visual Polish (Weeks 5-6)

**Skeuomorphic Features:**
- [x] Texture engine (4 textures)
- [x] Strike-through animation
- [x] Paper dust particles
- [x] Sound effects
- [x] Dynamic lighting
- [x] Shimmer completion effect

**Deliverables:**
- Full visual design system
- Animation library
- Sound system
- Settings UI

### Phase 3: Sync & Multi-Device (Weeks 7-9)

**Backend Integration:**
- [x] Authentication system
- [x] API endpoints
- [x] WebSocket sync
- [x] Conflict resolution
- [x] Dual account support

**Deliverables:**
- Backend API (Node.js or Rust)
- Real-time sync engine
- Conflict resolution system
- Account switching

### Phase 4: Advanced Features (Weeks 10-12)

**Desktop Features:**
- [x] Magnetic stacking
- [x] Fan toggle
- [x] Archive box
- [x] Daily reset
- [x] Calendar retrieval

**Deliverables:**
- Stacking system
- Archive interface
- Calendar view
- Daily reset automation

### Phase 5: Mobile Apps (Weeks 13-16)

**iOS App:**
- [x] Native Swift/SwiftUI app
- [x] Home screen widget (3 sizes)
- [x] Sync with desktop
- [x] Touch interactions

**Android App:**
- [x] Native Kotlin/Compose app
- [x] Home screen widget
- [x] Material You theming
- [x] Sync with desktop

**Deliverables:**
- iOS app (App Store ready)
- Android app (Play Store ready)
- Mobile widgets
- Cross-platform sync

### Phase 6: Polish & Launch (Weeks 17-18)

**Launch Preparation:**
- [x] Performance optimization
- [x] Bug fixes
- [x] User testing
- [x] Documentation
- [x] Marketing materials

**Deliverables:**
- Production-ready apps (all platforms)
- Landing page
- User documentation
- Press kit

---

## 10. Platform-Specific Requirements

### 10.1 Windows Desktop

**Window Management:**
- Register as system tray application
- Pin to desktop layer using Win32 API
- Support Windows 11 snap layouts
- DPI awareness (per-monitor DPI scaling)

**Permissions Required:**
- File system access (for local storage)
- Network access (for sync)

**Distribution:**
- Installer: NSIS or Inno Setup
- Auto-update: Electron/Tauri built-in updater
- Microsoft Store listing (optional)

### 10.2 macOS Desktop

**Window Management:**
- NSWindow with custom level
- Support for Mission Control
- Stage Manager compatibility
- Notarization required

**Permissions Required:**
- Network access (for sync)
- Accessibility (for global shortcuts)

**Distribution:**
- DMG installer
- Gatekeeper signing required
- Mac App Store listing (optional)

### 10.3 Linux Desktop

**Window Management:**
- X11 and Wayland support
- Desktop environment integration (GNOME, KDE)
- System tray icon support

**Distribution:**
- AppImage (universal)
- Flatpak (recommended)
- Snap package (optional)
- DEB/RPM packages (optional)

### 10.4 iOS

**Features:**
- Home screen widget (WidgetKit)
- Keyboard extension (optional)
- Siri shortcuts
- CloudKit or custom sync

**Requirements:**
- iOS 15+ deployment target
- SwiftUI for UI
- Combine for reactive data
- Core Data for local storage

**Distribution:**
- App Store submission
- TestFlight for beta testing

### 10.5 Android

**Features:**
- Home screen widget (Glance)
- Quick Settings tile (optional)
- Material You dynamic theming
- WorkManager for background sync

**Requirements:**
- Android 10+ (API 29+)
- Jetpack Compose for UI
- Room for local database
- Kotlin Coroutines for async

**Distribution:**
- Google Play Store
- APK direct download option

---

## Appendix A: Technical Dependencies

### Desktop Application

**Core Framework:**
- Tauri 1.5+ (Rust + Web frontend)
  - OR Electron 28+ (Node.js + Web frontend)

**Frontend:**
- React 18+ or Svelte 4+
- TypeScript 5+
- Vite 5+ (build tool)

**Rendering & Animation:**
- Three.js 0.160+ or PixiJS 7+
- Framer Motion 10+ or React Spring 9+
- GSAP 3+ (for complex animations)

**State Management:**
- Zustand 4+ or Jotai 2+
- Immer 10+ (immutable updates)

**Local Storage:**
- IndexedDB (via Dexie.js 3+)

**Audio:**
- Howler.js 2+ (audio library)

**Utilities:**
- date-fns 2+ (date manipulation)
- nanoid 5+ (ID generation)
- lodash 4+ (utilities)

### Mobile Applications

**iOS:**
- Swift 5.9+
- SwiftUI
- Combine
- Core Data
- WidgetKit

**Android:**
- Kotlin 1.9+
- Jetpack Compose 1.5+
- Room 2.6+
- WorkManager 2.9+
- Glance 1.0+

### Backend Services

**API Server:**
- Node.js 20+ with Express/Fastify
  - OR Rust with Actix-web/Axum

**Database:**
- PostgreSQL 15+ (primary data)
- Redis 7+ (caching, pub/sub)

**Real-time:**
- Socket.io 4+ or native WebSockets

**Authentication:**
- Auth0, Supabase Auth, or Firebase Auth

**File Storage:**
- AWS S3 or Cloudflare R2

---

## Appendix B: Success Metrics & KPIs

### User Engagement
- Daily Active Users (DAU): Target 80%+
- Tasks Created per Day: Target 5+
- Tasks Completed per Day: Target 4+
- Session Duration: Target 15+ minutes
- Retention (30-day): Target 60%+

### Technical Performance
- Sync Latency: Target <500ms (P95)
- App Load Time: Target <3s (P95)
- Crash-Free Sessions: Target >99.5%
- Animation Frame Rate: Target 60fps (P95)
- Memory Usage: Target <100MB (P95)

### Platform Adoption
- Desktop vs Mobile Usage: Monitor ratio
- Cross-platform Users: Target 40%+
- Widget Adoption (Mobile): Target 30%+

---

## Appendix C: Accessibility Requirements

### Keyboard Navigation
- Full keyboard accessibility (tab navigation)
- Keyboard shortcuts for all major actions
- Focus indicators (clear visual focus)

### Screen Reader Support
- ARIA labels on all interactive elements
- Semantic HTML structure
- Alt text for visual elements

### Visual Accessibility
- High contrast mode support
- Font size adjustability
- Color-blind friendly palette options
- Reduced motion option (disable animations)

### Motor Accessibility
- Large touch targets (min 44×44 dp on mobile)
- Drag alternatives (keyboard + button actions)
- Voice control support (Siri/Google Assistant)

---

## Appendix D: Security & Privacy

### Data Encryption
- At rest: AES-256 encryption
- In transit: TLS 1.3+
- End-to-end encryption (optional premium feature)

### Authentication
- OAuth 2.0 for social login
- Password requirements: 12+ chars, complexity rules
- Two-factor authentication (2FA) support
- Biometric authentication (mobile)

### Privacy
- GDPR compliant
- CCPA compliant
- Data export functionality
- Account deletion (right to be forgotten)
- No third-party analytics by default

### Local Data
- Encrypted local storage
- Secure key storage (system keychain)
- Auto-lock on inactivity (optional)

---

## Document Change Log

| Version | Date | Changes | Author |
|---------|------|---------|--------|
| 1.0 | Feb 13, 2026 | Initial comprehensive PRD | Claude |

---

**End of Document**