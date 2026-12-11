# Vitals Arcade Pharmacology Engine v0.1.0

Shared, versioned classification data for educational arcade games. No dependencies.

## Browser usage

```js
import { loadEngine } from '../shared/pharmacology/engine.mjs';
const engine = await loadEngine();
const medication = engine.pick('starter');
const drugClass = engine.getClass(medication.classId);
console.log(medication.genericName, drugClass.name);
```

Serve via HTTP(S), not file://. Handle loading errors before allowing gameplay. Do not silently substitute unvalidated data.

## API
- getClass(id), getMedication(id), getPack(id)
- listMedications(packId), isUnlocked(packId, clearedBlocks)
- sameClass(medicationIdA, medicationIdB)
- pick(packId, optionalRandomFunction)
- legacy(): exact Pharma Blocks classes and packs format
- validate(data): structural errors
- createEngine(data): validates, clones and freezes data

## Unity handoff
Import medications.v1.json as a TextAsset. Deserialize using serializable DTOs with arrays for classes, medications, packs and sources. Build dictionaries keyed by stable string IDs. Preserve pack ordering and unlockBlocks. Implement equivalent validation and test against the original game data before shipping. A C# implementation is not included yet.

## Clinical governance
All existing records are unreviewed. Recognition hints are draft and not universal. Mechanisms, adverse effects and nursing considerations remain empty. Before adding clinical content, verify drug-specific information against authoritative references, record precise source IDs and arrange qualified review. Structural validation is not medical review. No dosing, prescribing or administration guidance.

## Test results
20/20 checks executed against the current JSON and engine functions, including negative fixtures and exact compatibility with the existing Pharma Blocks arrays. HTTP module loading and device gameplay have not been tested. Existing live games remain unchanged.
