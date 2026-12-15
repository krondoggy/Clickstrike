// Use the combat role everywhere. Abilities describe what makes each troop unique.
// Solid silhouettes and cutouts stay legible on the smallest recruit cards.
const types = {
  frontline: ['Infantry', 'M12 1 22 5v6q0 7-10 12Q2 18 2 11V5Zm0 4v14q6-4 6-8V8Z'],
  ranged: ['Ranged', 'M22 2 18 14l-3-3-7 7v4L1 23l1-7h4l7-7-3-3Z'],
  cavalry: ['Cavalry', 'M3 22q1-5 9-10l-7 3-4-4 7-7V1l6 3q8 2 8 18Zm6-15a1.4 1.4 0 1 0 0 2.8A1.4 1.4 0 0 0 9 7m5-1q5 4 5 12l-3-2q1-5-2-10'],
  support: ['Support', 'M8 2h8v6h6v8h-6v6H8v-6H2V8h6Z'],
  magic: ['Magic', 'M11 1l3 8 8 3-8 3-3 8-3-8-7-3 7-3Zm9 0 1 3 3 1-3 1-1 3-1-3-3-1 3-1ZM5 17l1 2 3 1-3 1-1 3-1-3-3-1 3-1Z'],
  siege: ['Siege', 'M2 2h5v4h3V2h4v4h3V2h5v8h-2l1 9h2v3H1v-3h2l1-9H2Zm7 17h6v-4a3 3 0 0 0-6 0Z'],
  flying: ['Flying', 'M1 3q7 0 11 7 4-7 11-7l-2 6-5 2 4 1-3 4-3-1 1 3-3 4-3-4 1-3-3 1-3-4 4-1-5-2Z'],
  hero: ['Hero', 'M1 5l7 5 4-8 4 8 7-5-3 12H4ZM4 19h16v3H4Z'],
};

export const unitType = role => types[role][0];
export const typeIcon = role =>
  '<svg class="role-badge" data-role="'+role+'" viewBox="0 0 24 24" aria-hidden="true">'+
    '<path fill="currentColor" fill-rule="evenodd" stroke="none" d="'+types[role][1]+'"/></svg>';
