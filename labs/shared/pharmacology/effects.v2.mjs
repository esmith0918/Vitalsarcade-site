import {effects as base} from './effects.v1.mjs';
export const effects={...base,...{
  "amphetamine-stimulants": {
    "effect": "Increase dopamine and norepinephrine signaling",
    "mechanism": "Active amphetamines increase release and reduce reuptake; lisdexamfetamine is a prodrug.",
    "visual": "monoamine",
    "source": "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f22635fe-821d-4cde-aa12-419f8b53db81",
    "reviewStatus": "reference-linked-draft"
  },
  "ssri": {
    "effect": "Increase serotonin availability",
    "mechanism": "Inhibit serotonin reuptake; therapeutic benefits may take weeks.",
    "visual": "serotonin",
    "source": "https://www.ncbi.nlm.nih.gov/books/NBK554406/",
    "reviewStatus": "reference-linked-draft"
  },
  "snri": {
    "effect": "Increase serotonin and norepinephrine availability",
    "mechanism": "Inhibit reuptake of both transmitters; relative effects vary by drug.",
    "visual": "dual",
    "source": "https://pmc.ncbi.nlm.nih.gov/articles/PMC5715313/",
    "reviewStatus": "reference-linked-draft"
  },
  "benzodiazepines": {
    "effect": "Enhance inhibitory GABA signaling",
    "mechanism": "Positive allosteric modulation of GABA-A receptors.",
    "visual": "gaba",
    "source": "https://www.ncbi.nlm.nih.gov/books/NBK262334/",
    "reviewStatus": "reference-linked-draft"
  },
  "typical-antipsychotics": {
    "effect": "Reduce D2 receptor signaling",
    "mechanism": "Antagonize dopamine D2 receptors; other receptor effects vary.",
    "visual": "d2",
    "source": "https://www.ncbi.nlm.nih.gov/books/NBK590027/table/ch11schizophrenia.T.common_antipsychotic/",
    "reviewStatus": "reference-linked-draft"
  },
  "sodium-channel-antiseizure": {
    "effect": "Reduce repetitive neuronal firing",
    "mechanism": "Modulate voltage-gated sodium channels; other actions may contribute.",
    "visual": "sodium",
    "source": "https://pmc.ncbi.nlm.nih.gov/articles/PMC12169187/",
    "reviewStatus": "reference-linked-draft"
  }
}};
