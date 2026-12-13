/* Life-size exam scene around the big robot: a patient lying on a table and a nurse holding OTELO 1.
   Built in metres (same figures as the simulation), then scaled to the stage (1 m = 10 units)
   and shifted so the robot's contact point on the belly sits at the origin. */
import * as THREE from 'three';
import { makePerson, lyingPerson } from './people.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...o });
const shadow = m => { m.castShadow = true; m.receiveShadow = true; return m; };
const boxM = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = shadow(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)); b.position.set(x, y, z); return b; };

export const WARD_FLOOR = -11.15;   // stage units

export function buildWard() {
    const TABLE_TOP = 0.86;
    const SLOT = new THREE.Vector3(-0.42, TABLE_TOP + 0.255, 0);   // where the robot touches the belly
    const ward = new THREE.Group();
    ward.scale.setScalar(10);
    ward.position.copy(SLOT).multiplyScalar(-10);
    const inner = new THREE.Group(); ward.add(inner);

    // exam table
    const table = new THREE.Group(); table.position.set(-0.1, 0, 0); inner.add(table);
    table.add(boxM(1.95, 0.1, 0.72, std('#2c5f66', { roughness: 0.5 }), 0, TABLE_TOP - 0.05, 0));
    table.add(boxM(1.9, 0.02, 0.6, std('#efefe8'), 0, TABLE_TOP + 0.005, 0));
    const steel = std('#b9bec4', { metalness: 0.7, roughness: 0.3 });
    [[-0.85, -0.28], [-0.85, 0.28], [0.85, -0.28], [0.85, 0.28]].forEach(([x, z]) => table.add(boxM(0.05, TABLE_TOP - 0.1, 0.05, steel, x, (TABLE_TOP - 0.1) / 2, z)));

    // patient, lying on the back
    const patient = lyingPerson({ skin: '#b07656', top: '#b07656', bottom: '#3b4a6b', hair: '#1c140f', sleeves: 'skin' });
    patient.wrap.position.set(0.82, TABLE_TOP + 0.13, 0); table.add(patient.wrap);
    patient.torso.material = patient.M.skin;
    const shirt = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.1, 4, 12), std('#e0a33a')));
    shirt.scale.set(1.27, 1, 0.83); shirt.position.y = 0.5; patient.spine.add(shirt);

    // nurse, standing behind the table, both hands on the robot
    const nurse = makePerson({ skin: '#8d5a3f', top: '#1f8a78', bottom: '#1f8a78', hair: '#120c08', cap: '#1f8a78', sleeves: 'short' });
    nurse.root.position.set(-0.36, 0, -0.72); inner.add(nurse.root);
    [nurse.armL, nurse.armR].forEach((a, i) => { a.sh.rotation.set(-1.05, 0, (i ? -1 : 1) * 0.28); a.el.rotation.x = -0.75; });
    nurse.spine.rotation.x = 0.12;
    nurse.head.rotation.x = 0.35;

    // floor
    const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 64), std('#14191d', { roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; inner.add(floor);

    const tick = (t) => {
        nurse.head.rotation.y = Math.sin(t * 0.3) * 0.12;
    };
    return { group: ward, tick };
}
