import type { DemoScript } from '@x10/shared/demo';

export const script: DemoScript = {
  title: 'Night Rogaine: dusk campus orienteering',
  persona: 'demo-organiser',
  scenes: [
    {
      id: 'hook',
      say: [
        'Paper campus scavenger hunts fall apart when teams claim far-flung checkpoints four minutes apart and argue over late penalties.',
        'Night Rogaine turns the grounds into a live dusk orienteering map with hashed checkpoint tokens and automated hop checks.',
      ],
      async run(h) {
        await h.goto('/', 'demo-organiser');
        await h.pause(2400);
      },
    },
    {
      id: 'lenses',
      say: [
        'Every magenta ring scales with control points, double rings mark mandatory controls, and stars mark high-value bonuses.',
        'Switching to Route heat reveals every team’s trajectory across the contours, while Flags isolates held hops.',
      ],
      async run(h) {
        await h.click(h.page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: 'Route heat' }));
        await h.pause(2000);
        await h.click(h.page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: 'Flags' }));
        await h.pause(1800);
      },
    },
    {
      id: 'today-focus',
      say: [
        'Today surfaces Frostbite Four’s held hop right at the top: eight hundred metres in four minutes.',
        'Clicking it highlights the control and switches the map directly onto their dashed trajectory.',
      ],
      async run(h) {
        await h.click(h.page.getByRole('button', { name: /Frostbite Four.*hop held/i }));
        await h.pause(2200);
      },
    },
    {
      id: 'view-as',
      say: [
        'Switching View as to Team turns on player fog of war, dimming unvisited controls outside your head-torch range.',
        'Back as Organiser, every control and every team stays visible in real time.',
      ],
      async run(h) {
        await h.click(h.page.getByRole('radiogroup', { name: 'View as' }).getByRole('radio', { name: 'Team' }));
        await h.pause(2000);
        await h.click(h.page.getByRole('radiogroup', { name: 'View as' }).getByRole('radio', { name: 'Organiser' }));
        await h.pause(1200);
      },
    },
    {
      id: 'hop-check',
      say: [
        'In Hop Check, the organiser inspects the straight-line distance, elapsed seconds, and implied pace against the three-point-two metre-per-second ceiling.',
        'Held punches score zero until accepted, keeping the Finish Chute fair.',
      ],
      async run(h) {
        await h.goto('/hops', 'demo-organiser');
        await h.pause(1600);
        await h.fill(h.page.getByLabel(/Ruling note for Frostbite Four/i), 'Verified downhill sprint via path');
        await h.click(h.page.getByRole('button', { name: 'Accept hop' }).first());
        await h.pause(2000);
      },
    },
    {
      id: 'map-case',
      say: [
        'In Map Case, captains drag the what-if pace slider to solve the orienteering route for the minutes remaining.',
        'Greedy insertion plus two-opt returns the highest-scoring sequence that never exceeds the dusk clock.',
      ],
      async run(h) {
        await h.goto('/planner', 'demo-captain');
        await h.pause(2200);
      },
    },
    {
      id: 'punch-card',
      say: [
        'Captains punch checkpoints on their phone with a printed token, and duplicate or late punches are caught on the spot.',
        'Built on Microsoft Fabric Apps, Night Rogaine makes campus scavenger hunts fast to run and impossible to dispute.',
      ],
      async run(h) {
        await h.goto('/punch', 'demo-captain');
        await h.click(h.page.getByRole('button', { name: 'Scan token' }));
        await h.click(h.page.getByRole('button', { name: 'Submit punch' }));
        await h.pause(2200);
      },
    },
  ],
};
