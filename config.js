/* ============================================================
   HOME RESET: everything you might want to change lives here.

   Rules of thumb
   - Change any name, detail or message freely.
   - Keep each "id" the same once you've started using it. The app
     uses ids to remember what is checked off. New task = new id.
   - Mind the quotes and commas. If the app says config.js has a
     typo, undo your last edit.
   ============================================================ */
window.HomeReset = window.HomeReset || {};

HomeReset.config = {
  /* ---------- Daily Reset ----------
     essential: true  -> stays visible in Low-Energy Mode
     essential: false -> hidden in Low-Energy Mode            */
  dailyTarget: "10–15 minutes",
  daily: [
    { id: "dishes", name: "Dishes", detail: "Load or wash. No deep clean needed.", essential: true },
    { id: "trash", name: "Trash", detail: "Not full? Check it off anyway.", essential: true },
    { id: "pickup", name: "Quick pickup", detail: "10 minutes in the main living areas.", essential: false }
  ],

  /* ---------- Weekly schedule ----------
     A day with an "id" has a chore with a checkbox.
     Add "steps" to split a chore into separate checkboxes; it only
     counts as done when every step is checked.
     A day without an "id" just shows its message.
     "optional: true" means the app never suggests it.         */
  week: {
    monday: {
      id: "laundry", title: "Laundry", detail: "Four small steps. It’s done when it’s put away.",
      steps: [
        { id: "wash", name: "Wash clothes" },
        { id: "dry", name: "Dry clothes" },
        { id: "fold", name: "Fold clothes" },
        { id: "away", name: "Put clothes away" }
      ]
    },
    tuesday: { id: "bathroom", title: "Bathroom and toilet", detail: "Clean the bathroom, then the toilet." },
    wednesday: { title: "Light day", message: "No major chore today. The daily reset is plenty." },
    thursday: { id: "floors", title: "Floors and general cleaning", detail: "Vacuum or sweep, then handle anything obvious. Not a deep clean." },
    friday: { id: "catchup", optional: true, title: "Optional catch-up", detail: "Only if something really needs attention. Otherwise, skip it." },
    saturday: { title: "Open day", message: "No chores scheduled. Today is for errands and whatever you like." },
    sunday: { title: "Shared time", message: "Today is protected for time together. Chores can wait." }
  },
  weekStartsOn: "monday", // when the weekly checklist clears

  /* ---------- Low-Energy Mode ---------- */
  lowEnergy: {
    hint: "Hides everything but the essentials.",
    message: "Just do the essentials tonight. The rest can wait. One difficult day doesn’t undo your progress.",
    turnOffOvernight: false // true = switches itself off each new day
  },

  /* ---------- Evening rhythm (shown on This Week) ---------- */
  rhythm: [
    { time: "5:00–6:00", what: "Dinner" },
    { time: "6:00–6:15", what: "Daily reset" },
    { time: "6:15–6:30", what: "Scheduled chore" },
    { time: "6:30–8:30", what: "Free time" },
    { time: "8:30–9:00", what: "Bedtime routine" }
  ],
  rhythmNote: "Weekdays, give or take. If dinner runs late, slide it all back.",
  // 24-hour clock, decimals allowed (20.5 = 8:30 PM)
  hours: { evening: 17, windDown: 20.5, morning: 5 },

  /* ---------- Messages at the top of Today ---------- */
  messages: {
    morning: "Good morning.",
    afternoon: "Good afternoon.",
    evening: "Let’s reset the house.",
    beforeEvening: "Nothing needed until after dinner.",
    weekend: "Do the small stuff whenever it suits you.",
    startWith: "Start with: ", // followed by the next task's name
    dailyDone: "The house is reset.",
    dailyDoneNote: "Enjoy your evening.",
    choreLeft: "If you have a little more in you: ", // followed by the chore
    essentialsDone: "Essentials done.",
    essentialsDoneNote: "That’s enough for today. Go rest.",
    windDown: "Time to wind down.",
    windDownNote: "Anything left can wait."
  },

  /* ---------- Honey-Do ----------
     starterProjects are only used the very first time the app opens. */
  maxActiveProjects: 2,
  starterProjects: [
    { id: "freezer", name: "Fix the freezer", priority: "high", status: "active" },
    { id: "fence-gate", name: "Fix the fence gate", priority: "medium", status: "soon" },
    { id: "laundry-hinge", name: "Fix the laundry door hinge", priority: "low", status: "whenever" }
  ]
};
