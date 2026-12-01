/* NOVA's Mystery Lab: case list and daily rotation. v001. No dependencies. Safe to delete.
 *
 * CLINICAL STATUS: all five cases approved 2026-12-01 by Eric Smith for general nursing educational practice.
 * Reviewed against general nursing references. Not ATI-reviewed and not ATI-approved.
 *
 * Publishing rules (enforced in nova-lab.js):
 *   - The public site only uses cases with approved: true.
 *   - Rotation only runs once LAUNCH_DATE is set ("YYYY-MM-DD"). Set 2026-12-01 after publication was approved.
 *   - Until then the lab only opens in preview mode: add ?novalab=preview to the page address.
 *
 * Grading uses each choice's stable id compared with answerId. Choice order on screen is shuffled.
 *
 * Wording revised 2026-12-01 (pending review): wrong-choice feedback no longer starts with "Not quite."
 * because the lab already shows "Not quite. Take another look." as the heading. Case 001 explanation split
 * into explanation + learnWhy (see revisedForReview on that case).
 *
 * v003 (2026-12-01, pending review): every case now has a "Learn why" section with nursing priorities.
 * Case 001 scenario gives a respiratory rate. Added text is from general nursing references.
 *
 * v004 (2026-12-01, pending review): Case 003 rewritten as a nursing-priority question (assess first).
 * Case 001 Learn why leads with airway/breathing and escalation; naloxone framed for suspected opioid toxicity.
 * Case 005 Learn why: no forehead rule-out, thrombolytic eligibility described as multi-factor.
 */
(function () {
  "use strict";

  var LAUNCH_DATE = "2026-12-02"; /* Approved 2026-12-01. Day one shows the first published case (Case 001). */

  var CASES = [
    {
      id: "001",
      title: "The Breathless Patient",
      subject: "Acid-base balance",
      approved: true,
      scenario: "A patient is 2 hours after surgery and received opioid pain medicine. The patient is drowsy and barely breathing, with slow, shallow breaths (respiratory rate 8/min).",
      labs: "Arterial blood gas: pH 7.30, PaCO₂ 55 mmHg, HCO₃⁻ 24 mEq/L",
      question: "Which primary acid-base disorder is most likely?",
      clue: "Acidosis means a low pH. CO₂ is an acid. Is the PaCO₂ high or low?",
      answerId: "resp-acidosis",
      choices: [
        { id: "resp-acidosis", text: "Respiratory acidosis" },
        { id: "met-acidosis", text: "Metabolic acidosis",
          feedback: "The pH is acidic, so acidosis is right. But in metabolic acidosis the HCO₃⁻ is low. This patient's HCO₃⁻ is 24, which is in range. The PaCO₂ is the value that is out of range." },
        { id: "resp-alkalosis", text: "Respiratory alkalosis",
          feedback: "Respiratory alkalosis has a high pH and a low PaCO₂. This patient has the opposite: a low pH and a high PaCO₂." }
      ],
      correct: "Case closed! Respiratory acidosis.",
      /* REVISED 2026-12-01, PENDING CLINICAL REVIEW: the explanation was split into a short answer and an optional
       * "Learn why" section. No reasoning was removed; the two parts together match the reviewed draft. */
      revisedForReview: "2026-12-01: explanation split into short answer + Learn why. v003: respiratory rate added; Learn why adds uncompensated + nursing priorities. v004: Learn why leads with airway, breathing, escalation; naloxone tied to suspected opioid toxicity",
      explanation: "A pH of 7.30 is below 7.35, so this is acidosis. The PaCO₂ of 55 is high, and CO₂ acts as an acid. The HCO₃⁻ of 24 is in range, so a metabolic problem does not explain the low pH. Slow, shallow breathing holds CO₂ in. The primary disorder is respiratory acidosis.",
      learnWhy: "Find the primary disorder first. A high PaCO₂ pushes the pH down, and slow, shallow breathing points to the lungs as the cause. Then check for compensation. When the lungs are the cause, the kidneys can help by keeping more HCO₃⁻. That is metabolic compensation, and it builds over days. This patient's HCO₃⁻ is in range, so this is uncompensated respiratory acidosis. Nursing priority: a respiratory rate of 8/min with drowsiness is an emergency. Stay with the patient. Assess airway, breathing, SpO₂, and level of consciousness, try to wake the patient, and call the rapid response team. Support breathing with oxygen, and a bag-valve mask if needed. Because opioid toxicity is suspected here, the provider or protocol may call for naloxone. It reverses opioids, not other causes of respiratory acidosis."
    },
    {
      id: "002",
      title: "The Missing Potassium",
      subject: "Electrolytes",
      approved: true,
      scenario: "A patient has taken furosemide, a loop diuretic, for one week. Today the patient reports leg cramps and muscle weakness.",
      labs: "Lab result: potassium 3.0 mEq/L",
      question: "Which electrolyte imbalance explains these findings?",
      clue: "“Kal” refers to potassium. “Hypo” means low. Is 3.0 below the expected range?",
      answerId: "hypokalemia",
      choices: [
        { id: "hypokalemia", text: "Hypokalemia" },
        { id: "hyperkalemia", text: "Hyperkalemia",
          feedback: "Hyperkalemia means the potassium is too high. This patient's potassium is 3.0, which is low." },
        { id: "hyponatremia", text: "Hyponatremia",
          feedback: "Hyponatremia is low sodium. The out-of-range lab here is potassium." }
      ],
      correct: "Case closed! Hypokalemia.",
      explanation: "The expected potassium level is about 3.5 to 5.0 mEq/L. Loop diuretics like furosemide make the kidneys lose potassium in the urine. Low potassium can cause muscle weakness, leg cramps, and abnormal heart rhythms, so the heart is watched closely.",
      revisedForReview: "v003: Learn why added",
      learnWhy: "Watch the heart. Low potassium can cause flat T waves, U waves, and dangerous dysrhythmias on the ECG. It also raises the risk of digoxin toxicity. Report the result, give potassium replacement as ordered, and encourage potassium-rich foods such as bananas, potatoes, and spinach. IV potassium is always diluted and given slowly on a pump. It is never given as an IV push."
    },
    {
      id: "003",
      title: "The Racing Heart",
      subject: "Clinical judgment",
      approved: true,
      scenario: "A patient on the medical unit has a fever. The patient says, “My heart is pounding.” NOVA, the student nurse, counts the pulse and notices it is fast.",
      labs: "Temperature 39°C (102.2°F). Heart rate 118/min, regular.",
      question: "What should the nurse do first?",
      clue: "A fever can speed up the heart. But should a nurse assume that is the only cause?",
      answerId: "assess",
      choices: [
        { id: "assess", text: "Check blood pressure, breathing, oxygen saturation, and other symptoms" },
        { id: "fever-reducer", text: "Give the fever reducer and recheck the pulse later",
          feedback: "A fever reducer may be part of the plan, but gather data first. If something else is driving the fast heart rate, like dehydration or a worsening infection, treating the fever alone could delay finding it." },
        { id: "rest", text: "Tell the patient to rest and recheck in 4 hours",
          feedback: "Rest is fine, but waiting 4 hours without checking could miss a patient who is getting worse. A new fast heart rate needs a closer look now." }
      ],
      correct: "Case closed! Assess first.",
      explanation: "A heart rate of 118/min is tachycardia (above 100/min in an adult). Fever may explain part of it, but the nurse can't know that without more data. A full set of vital signs and a quick symptom check show whether the patient is stable or getting worse.",
      revisedForReview: "v004: rewritten as a nursing-priority question",
      learnWhy: "Fever can raise the heart rate, but so can dehydration, pain, anxiety, bleeding, and a worsening infection. Before treating, gather data: blood pressure, respiratory rate, oxygen saturation, level of consciousness, and how much the patient is drinking and urinating. A fast heart rate with low blood pressure, fast breathing, or new confusion can be an early sign of sepsis and needs to be reported right away. Assess first, then act."
    },
    {
      id: "004",
      title: "The Wheezing Patient",
      subject: "Respiratory",
      approved: true,
      scenario: "A patient with asthma is short of breath. Listening with a stethoscope, the nurse hears a high-pitched whistling sound that is loudest when the patient breathes out.",
      labs: null,
      question: "What is the most likely cause of this sound?",
      clue: "Asthma makes the muscles around the airways tighten.",
      answerId: "narrow-airways",
      choices: [
        { id: "narrow-airways", text: "Air moving through narrowed airways" },
        { id: "alveolar-fluid", text: "Fluid in the small air sacs of the lungs",
          feedback: "Fluid in the air sacs causes crackles, a popping or bubbling sound." },
        { id: "pleural-rub", text: "Inflamed pleural layers rubbing together",
          feedback: "Inflamed pleural layers cause a pleural friction rub, a grating or scratchy sound." }
      ],
      correct: "Case closed! Narrowed airways.",
      explanation: "This sound is called a wheeze. In asthma the airways tighten, swell, and make extra mucus. Air has to squeeze through a smaller space, and that makes the whistling sound. Wheezes are often heard best when the patient breathes out.",
      revisedForReview: "v003: Learn why added",
      learnWhy: "Nursing priorities: sit the patient upright, give oxygen as ordered, and expect a quick-relief bronchodilator such as albuterol. Then listen again to see if the wheezing improves. Watch for a danger sign called a silent chest. If a patient in distress stops wheezing and breath sounds become very quiet, air may barely be moving. That is an emergency, not an improvement."
    },
    {
      id: "005",
      title: "The Sudden Weakness",
      subject: "Neurology",
      approved: true,
      scenario: "A 68-year-old patient was talking normally at lunch. Twenty minutes ago the right side of the patient's face began to droop, the right arm became weak, and the patient's speech became slurred.",
      labs: null,
      question: "Which condition should the nurse suspect first?",
      clue: "Think FAST: Face, Arms, Speech, Time.",
      answerId: "stroke",
      choices: [
        { id: "stroke", text: "Stroke" },
        { id: "bells-palsy", text: "Bell's palsy",
          feedback: "Bell's palsy weakens one side of the face. It does not cause arm weakness." },
        { id: "syncope", text: "Fainting (syncope)",
          feedback: "Fainting is a brief loss of consciousness. This patient is awake and has weakness on one side of the body." }
      ],
      correct: "Case closed! Suspect a stroke.",
      explanation: "Sudden face drooping, arm weakness on one side, and slurred speech are classic warning signs of a stroke. A suspected stroke is an emergency. Get help right away and note the time the patient was last seen well, because treatment choices depend on time. Check blood glucose too. Low blood sugar (hypoglycemia) can cause stroke-like symptoms, so a glucose check is part of the first assessment. Do it quickly alongside calling for help, not instead of it.",
      revisedForReview: "v003: Learn why added. v004: no forehead rule-out; thrombolytic eligibility multi-factor",
      learnWhy: "Bell's palsy affects only the face. Arm weakness and slurred speech point beyond the face, so treat this as a possible stroke. The pattern of facial weakness alone can't rule a stroke in or out. That takes a provider's exam and brain imaging. Whether clot-dissolving medicine is an option depends on several things, including the time last known well, imaging that rules out bleeding, blood pressure, and bleeding risk. The nurse's job is to recognize it, get help fast, and record the time. Keep the patient NPO (nothing by mouth) until a swallow screen is done."
    }
  ];

  /* Whole days between two local calendar dates. Uses calendar parts, so daylight saving changes do not shift the count. */
  function dayNumber(d) { return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); }
  function parseLocalDate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || "");
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  function localDateKey(d) {
    function p(n) { return (n < 10 ? "0" : "") + n; }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }

  /* Pick the case for a calendar date from a list, counting from a start date. Returns null before the start date. */
  function pickForDate(list, startDate, date) {
    if (!list.length || !startDate) return null;
    var days = dayNumber(date) - dayNumber(startDate);
    if (days < 0) return null;
    return list[days % list.length];
  }

  function published() { return CASES.filter(function (c) { return c.approved === true; }); }

  window.NOVA_CASES = {
    version: "001",
    cases: CASES,
    launchDate: LAUNCH_DATE,
    published: published,
    pickForDate: pickForDate,
    parseLocalDate: parseLocalDate,
    localDateKey: localDateKey,
    /* Public case for a date: only approved cases, only after launch. */
    publicCaseFor: function (date) { return pickForDate(published(), parseLocalDate(LAUNCH_DATE), date || new Date()); }
  };
})();
