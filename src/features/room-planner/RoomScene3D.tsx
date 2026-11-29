import { Canvas, type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls, RoundedBox } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { getCamera, MXA920 } from "./device-catalog";
import { assessSeats, chairRotationY, generateSeats, tableDimensions } from "./planner-engine";
import { Button } from "@/components/ui/button";
import { roomOutline, roomRayEnd, roomContains, interiorPoint } from "./room-geometry";
import { cameraPreview, displayMount, dragLook } from "./camera-preview";
import { roomWalls } from "./wall-geometry";
import { RotateCcw, Video, Users, Box } from "lucide-react";
import type { Point, RoomPlan } from "./planner-types";

type SceneProps = {
  plan: RoomPlan;
  readOnly: boolean;
  onChange: (plan: RoomPlan) => void;
};

type DraggableProps = {
  point: Point;
  height?: number;
  plan: RoomPlan;
  readOnly: boolean;
  label: string;
  onMove: (point: Point) => void;
  onDragging: (dragging: boolean) => void;
  children: React.ReactNode;
};

function tokenColor(token: string): string {
  const value = getComputedStyle(document.querySelector(".planner-page") ?? document.documentElement).getPropertyValue(`--${token}`).trim();
  if (!value) return "hsl(0, 0%, 50%)";
  const [hue, saturation, lightness] = value.split(/\s+/);
  return `hsl(${hue}, ${saturation}, ${lightness})`;
}

const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const intersection = new THREE.Vector3();
type PointerCaptureTarget = { setPointerCapture: (id: number) => void; releasePointerCapture: (id: number) => void };

function Draggable({ point, height = 0, plan, readOnly, label, onMove, onDragging, children }: DraggableProps) {
  const [dragging, setDragging] = useState(false);
  const position: [number, number, number] = [point.x - plan.width / 2, height, point.y - plan.length / 2];

  function move(event: ThreeEvent<PointerEvent>) {
    if (!dragging || readOnly) return;
    event.stopPropagation();
    if (event.ray.intersectPlane(groundPlane, intersection)) {
      onMove({ x: intersection.x + plan.width / 2, y: intersection.z + plan.length / 2 });
    }
  }

  return (
    <group
      position={position}
      onPointerDown={(event) => {
        if (readOnly || event.button !== 0) return;
        event.stopPropagation();
        (event.target as unknown as PointerCaptureTarget).setPointerCapture(event.pointerId);
        setDragging(true);
        onDragging(true);
      }}
      onPointerMove={move}
      onPointerUp={(event) => {
        if (!dragging) return;
        event.stopPropagation();
        (event.target as unknown as PointerCaptureTarget).releasePointerCapture(event.pointerId);
        setDragging(false);
        onDragging(false);
      }}
      onPointerCancel={() => { setDragging(false); onDragging(false); }}
      userData={{ label }}
    >
      {children}
    </group>
  );
}

function Floor({ plan }: { plan: RoomPlan }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.fillStyle = tokenColor("muted");
    context.fillRect(0, 0, 256, 256);
    context.strokeStyle = tokenColor("border");
    context.lineWidth = 2;
    for (let index = 0; index <= 256; index += 32) {
      context.beginPath(); context.moveTo(index, 0); context.lineTo(index, 256); context.stroke();
      context.beginPath(); context.moveTo(0, index); context.lineTo(256, index); context.stroke();
    }
    const map = new THREE.CanvasTexture(canvas);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(plan.width / 2, plan.length / 2);
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
  }, [plan.width, plan.length]);

  useEffect(() => () => texture?.dispose(), [texture]);
  const floorShape = useMemo(() => { const shape = new THREE.Shape(); roomOutline(plan).forEach((p,i) => { if(i===0) shape.moveTo(p.x-plan.width/2,p.y-plan.length/2); else shape.lineTo(p.x-plan.width/2,p.y-plan.length/2); }); shape.closePath(); return shape; }, [plan.outline,plan.width,plan.length]);
  return (
    <mesh rotation-x={Math.PI / 2} receiveShadow>
      <shapeGeometry args={[floorShape]} />
      <meshStandardMaterial side={THREE.DoubleSide} map={texture} color={tokenColor("card")} roughness={0.88} metalness={0.02} />
    </mesh>
  );
}

function Chair({ x, z, angle, review }: { x: number; z: number; angle: number; review: boolean }) {
  const color = tokenColor(review ? "accent" : "planner-upholstery");
  return (
    <group position={[x, 0, z]} rotation-y={chairRotationY({ angle })}>
      <RoundedBox args={[0.48, 0.09, 0.48]} radius={0.06} position-y={0.46} castShadow>
        <meshStandardMaterial color={color} roughness={0.64} />
      </RoundedBox>
      <RoundedBox args={[0.48, 0.54, 0.08]} radius={0.04} position={[0, 0.75, 0.2]} castShadow>
        <meshStandardMaterial color={color} roughness={0.68} />
      </RoundedBox>
      {[[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].map(([legX, legZ], index) => (
        <mesh key={index} position={[legX, 0.23, legZ]} castShadow>
          <cylinderGeometry args={[0.025, 0.025, 0.44, 8]} />
          <meshStandardMaterial color={tokenColor("foreground")} metalness={0.5} roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

function CameraCoverage({ plan }: { plan: RoomPlan }) {
  const device = getCamera(plan.cameraId);
  const geometry = useMemo(() => {
    const origin = new THREE.Vector3(plan.camera.x - plan.width / 2, plan.cameraHeight, plan.camera.y - plan.length / 2);
    const points: THREE.Vector3[] = [];
    [-device.horizontalFov / 2, device.horizontalFov / 2].forEach((angle) => {
      const radians = angle * Math.PI / 180;
      const dx = Math.sin(radians);
      const dz = Math.cos(radians);
      const xLimit = dx >= 0 ? plan.width / 2 - origin.x : -plan.width / 2 - origin.x;
      const zLimit = dz >= 0 ? plan.length / 2 - origin.z : -plan.length / 2 - origin.z;
      const distance = Math.max(0, Math.min(Math.abs(dx) > 0.0001 ? xLimit / dx : Infinity, Math.abs(dz) > 0.0001 ? zLimit / dz : Infinity));
      const hit=roomRayEnd(plan,radians);
      const end = new THREE.Vector3(hit.x-plan.width/2, 0.05, hit.y-plan.length/2);
      points.push(origin, end);
    });
    return new THREE.BufferGeometry().setFromPoints(points);
  }, [plan, device]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <lineSegments geometry={geometry}><lineBasicMaterial color={tokenColor("accent")} transparent opacity={0.8} /></lineSegments>;
}

function MicrophoneCoverage({ plan }: { plan: RoomPlan }) {
  if (plan.microphoneId !== "shure-mxa920") return null;
  return (
    <mesh position={[plan.microphone.x - plan.width / 2, plan.height - 0.08, plan.microphone.y - plan.length / 2]} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[MXA920.standardAreaSide, MXA920.standardAreaSide]} />
      <meshBasicMaterial color={tokenColor("primary")} transparent opacity={0.09} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
}

function CameraRig({ plan, view }: { plan: RoomPlan; view: "overview" | "camera" | "participant" }) {
  const { camera, size, gl } = useThree();
  const { width, length, cameraHeight, cameraId } = plan;
  const cameraX = plan.camera.x;
  const cameraY = plan.camera.y;
  useEffect(() => {
    const perspective = camera as THREE.PerspectiveCamera;
    if (view === "camera") {
      const preview = cameraPreview(plan);
      perspective.position.set(...preview.position);
      perspective.lookAt(...preview.target);
      perspective.fov = preview.verticalFov;
    } else if (view === "participant") {
      const position={x:plan.width/2,y:plan.length-1.1};
      const viewer=roomContains(plan,position)?position:interiorPoint(roomOutline(plan));
      perspective.position.set(viewer.x-plan.width/2, 1.25, viewer.y-plan.length/2);
      perspective.lookAt(plan.camera.x-plan.width/2, 1.25, plan.camera.y-plan.length/2);
      perspective.fov = 58;
    } else {
      perspective.position.set(plan.width * 0.9, Math.max(plan.width, plan.length) * 0.95, plan.length * 0.95);
      perspective.lookAt(0, 0, 0);
      perspective.fov = 43;
    }
    perspective.updateProjectionMatrix();
  }, [camera, width, length, cameraHeight, cameraId, cameraX, cameraY, view]);

  useEffect(() => {
    if(view!=="overview")return;
    const perspective=camera as THREE.PerspectiveCamera;
    const extent=Math.max(plan.width,plan.length,plan.height*1.6);
    perspective.position.set(extent*.95,extent*1.1,extent*1.1);
    perspective.lookAt(0,plan.height*.3,0);
    perspective.updateProjectionMatrix();
  },[camera,plan.height,plan.width,plan.length,view]);

  useEffect(() => {
    const perspective = camera as THREE.PerspectiveCamera;
    perspective.aspect = size.width / Math.max(1, size.height);
    perspective.updateProjectionMatrix();
  }, [camera, size.width, size.height]);

  useEffect(() => {
    if (view === "overview") return;
    const canvas = gl.domElement;
    let pointer: { id: number; x: number; y: number } | null = null;
    const euler = new THREE.Euler(0, 0, 0, "YXZ");
    const down = (event: PointerEvent) => {
      if (event.button !== 0 || pointer) return;
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
      canvas.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      if (!pointer || pointer.id !== event.pointerId) return;
      euler.setFromQuaternion(camera.quaternion, "YXZ");
      const next = dragLook(euler.y, euler.x, event.clientX - pointer.x, event.clientY - pointer.y);
      euler.set(next.pitch, next.yaw, 0, "YXZ");
      camera.quaternion.setFromEuler(euler);
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    };
    const up = (event: PointerEvent) => {
      if (pointer?.id !== event.pointerId) return;
      pointer = null;
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("lostpointercapture", up);
    return () => {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("lostpointercapture", up);
    };
  }, [camera, gl, view]);
  return null;
}

function ReadySignal({ onReady }: { onReady: () => void }) {
  const frames = useRef(0);
  useFrame(() => {
    frames.current += 1;
    if (frames.current === 2) onReady();
  });
  return null;
}

function SceneContent({ plan, readOnly, onChange, view, onReady }: SceneProps & { view: "overview" | "camera" | "participant"; onReady: () => void }) {
  const [dragging, setDragging] = useState(false);
  const dimensions = tableDimensions(plan);
  const seats = generateSeats(plan);
  const assessments = assessSeats(plan);
  const display = displayMount(plan);
  const objectReadOnly = readOnly || view !== "overview";
  return (
    <>
      <CameraRig plan={plan} view={view} />
      <ReadySignal onReady={onReady} />
      <ambientLight intensity={0.65} />
      <directionalLight position={[3, 9, 4]} intensity={1.6} castShadow shadow-mapSize={[1024, 1024]} />
      <Environment resolution={128}>
        <Lightformer intensity={1.8} position={[0, 5, 0]} scale={[10, 10, 1]} />
        <Lightformer intensity={0.8} position={[-5, 2, -1]} rotation-y={Math.PI / 2} scale={[12, 2, 1]} />
      </Environment>
      <Floor plan={plan} />
      {roomWalls(plan).map((wall,i)=><mesh key={i} position={wall.position} rotation-y={wall.rotation} receiveShadow userData={{label:"Raumwand",height:plan.height}}><boxGeometry args={wall.size}/><meshStandardMaterial color={tokenColor("card")} roughness={.92} transparent={view==="overview"} opacity={view==="overview" ? .25 : 1} depthWrite={view!=="overview"}/></mesh>)}
      <mesh position={[plan.camera.x - plan.width / 2, display.centerHeight, -plan.length / 2 + 0.09]} castShadow>
        <boxGeometry args={[plan.displaySize * 0.022, display.height, 0.07]} />
        <meshStandardMaterial color={tokenColor("foreground")} metalness={0.25} roughness={0.3} />
      </mesh>
      <Draggable onDragging={setDragging} point={plan.table} plan={plan} readOnly={objectReadOnly} label="Tisch" onMove={(table) => onChange({ ...plan, table })}>
        {plan.tableShape === "oval" ? (
          <mesh position-y={0.73} scale={[dimensions.width / 2, 0.09, dimensions.length / 2]} castShadow>
            <sphereGeometry args={[1, 48, 16]} />
            <meshStandardMaterial color={tokenColor("muted-foreground")} roughness={0.5} />
          </mesh>
        ) : (
          <RoundedBox args={[dimensions.width, 0.12, dimensions.length]} radius={0.08} position-y={0.73} castShadow>
            <meshStandardMaterial color={tokenColor("muted-foreground")} roughness={0.5} />
          </RoundedBox>
        )}
        <mesh position-y={0.36} castShadow><cylinderGeometry args={[0.18, 0.26, 0.7, 16]} /><meshStandardMaterial color={tokenColor("foreground")} metalness={0.55} roughness={0.38} /></mesh>
      </Draggable>
      {seats.map((seat, index) => (
        <Chair key={seat.id} x={seat.position.x - plan.width / 2} z={seat.position.y - plan.length / 2} angle={seat.angle} review={assessments[index].result === "pruefen"} />
      ))}
      {view !== "camera" && <Draggable onDragging={setDragging} point={plan.camera} height={plan.cameraHeight} plan={plan} readOnly={objectReadOnly} label="Kamera" onMove={(camera) => onChange({ ...plan, camera })}>
        <RoundedBox args={[0.62, 0.13, 0.15]} radius={0.04} castShadow><meshStandardMaterial color={tokenColor("foreground")} metalness={0.35} roughness={0.35} /></RoundedBox>
        <mesh position-z={0.09} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.045, 0.045, 0.035, 20]} /><meshStandardMaterial color={tokenColor("accent")} metalness={0.3} /></mesh>
      </Draggable>}
      {plan.microphoneId === "shure-mxa920" && (
        <Draggable onDragging={setDragging} point={plan.microphone} height={plan.height - 0.12} plan={plan} readOnly={objectReadOnly} label="Deckenmikrofon" onMove={(microphone) => onChange({ ...plan, microphone })}>
          <RoundedBox args={[0.58, 0.06, 0.58]} radius={0.04} castShadow><meshStandardMaterial color={tokenColor("card")} roughness={0.65} /></RoundedBox>
        </Draggable>
      )}
      {plan.speakerId === "yamaha-vxc4" && plan.speakers.map((speaker, index) => (
        <Draggable key={index} onDragging={setDragging} point={speaker} height={plan.height - 0.1} plan={plan} readOnly={objectReadOnly} label={`Lautsprecher ${index + 1}`} onMove={(point) => {
          const speakers = plan.speakers.map((item, itemIndex) => itemIndex === index ? point : item);
          onChange({ ...plan, speakers });
        }}>
          <mesh rotation-x={Math.PI / 2}><cylinderGeometry args={[0.16, 0.13, 0.1, 24]} /><meshStandardMaterial color={tokenColor("card")} roughness={0.7} /></mesh>
        </Draggable>
      ))}
      {view === "overview" && <CameraCoverage plan={plan} />}
      {view === "overview" && <MicrophoneCoverage plan={plan} />}
      <ContactShadows position-y={0.015} opacity={0.26} scale={Math.max(plan.width, plan.length) * 1.4} blur={2.6} far={5} />
      {view === "overview" && <OrbitControls enabled={!dragging} makeDefault enableDamping dampingFactor={0.08} maxPolarAngle={Math.PI / 2.05} minDistance={3} maxDistance={35} />}
    </>
  );
}

export function RoomScene3D(props: SceneProps) {
  const [view, setView] = useState<"overview" | "camera" | "participant">("overview");
  const [ready, setReady] = useState(false);
  const [reset, setReset] = useState(0);
  const device = getCamera(props.plan.cameraId);
  return (
    <section className="planner-scene min-w-0 overflow-hidden bg-muted text-foreground" aria-label="Interaktive 3D-Raumszene">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-background px-4 py-3">
        <h2 className="text-sm font-semibold">Raumansicht</h2>
        <div className="flex flex-wrap gap-1" aria-label="Kameravorschau">
          {([["overview", "Übersicht", Box], ["camera", "Gerätekamera", Video], ["participant", "Teilnehmer", Users]] as const).map(([id, label, Icon]) => (
            <Button key={id} type="button" variant="ghost" size="sm" aria-pressed={view === id} onClick={() => setView(id)} className="h-8 rounded-sm text-xs aria-pressed:bg-primary aria-pressed:text-primary-foreground"><Icon className="h-3.5 w-3.5" />{label}</Button>
          ))}
          <Button type="button" variant="ghost" size="icon" className="h-8 w-8 rounded-sm" title="Ansicht zurücksetzen" aria-label="Ansicht zurücksetzen" onClick={() => setReset((value) => value + 1)}><RotateCcw className="h-4 w-4" /></Button>
        </div>
      </div>
      <div className="planner-viewport relative grid w-full items-center" data-scene-ready={ready ? "true" : undefined} data-camera-view={view}>
        {!ready && <div className="absolute inset-0 z-10 grid place-items-center bg-muted text-sm text-muted-foreground">Raumansicht wird geladen …</div>}
        <div className={view === "camera" ? "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" : "absolute inset-0"} style={view === "camera" ? { aspectRatio: cameraPreview(props.plan).aspect, width: `min(100cqw, ${cameraPreview(props.plan).aspect * 100}cqh)` } : undefined}>
          <Canvas shadows dpr={[1, 1.5]} camera={{ position: [8, 8, 9], fov: 43, near: 0.05, far: 150 }} gl={{ antialias: true, powerPreference: "high-performance" }}>
            <SceneContent key={reset} {...props} view={view} onReady={() => setReady(true)} />
          </Canvas>
        </div>
      </div>
      <div className="flex flex-wrap justify-between gap-2 border-t bg-background px-4 py-3 text-xs text-muted-foreground"><span>{props.plan.width.toFixed(1)} × {props.plan.length.toFixed(1)} × {props.plan.height.toFixed(1)} m · {props.plan.seatCount} Plätze</span><span>{view === "camera" ? `${device.model} · ${device.horizontalFov}° H / ${device.verticalFov}° V` : props.readOnly ? "Importvorschau" : "Raumplanung"}</span></div>
    </section>
  );
}
