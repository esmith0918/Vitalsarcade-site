// Shared study data. Never infer compatibility from missing evidence.
export const pharmaLibrary = {
 reviewer:'Project owner', status:'Pending clinical review',
 families:{
 'ace-inhibitors':['ACE normally helps convert angiotensin I to angiotensin II, a signal that tightens vessels.','Inhibiting ACE reduces that signal. Vessels can relax and blood pressure can fall.','Watch blood pressure, kidney function and potassium. Tongue or throat swelling can threaten the airway and needs emergency attention.','ACE inhibited'],
 arb:['Angiotensin II activates AT1 receptors, signaling vessels to tighten.','Blocking AT1 reduces that tightening signal. Arteries can relax and blood pressure can fall.','Watch for low blood pressure, high potassium and changes in kidney function.','AT1 blocked'],
 'dhp-ccb':['Calcium entering arterial muscle through L-type channels helps the muscle contract.','Blocking some of that entry relaxes the muscle. Wider arteries reduce resistance to blood flow.','Watch for dizziness, low blood pressure and swelling around the ankles.','Less calcium enters'],
 'beta-blockers':['Adrenaline can speed the heart through beta-1 receptors.','Blocking cardiac beta receptors reduces that response. The heart can beat more slowly. Selectivity varies by medication.','Watch pulse and blood pressure. A very slow pulse with fainting needs urgent evaluation.','Beta signal reduced'],
 statins:['The liver uses HMG-CoA reductase to make cholesterol. Each gold dot represents newly made cholesterol.','Inhibiting this enzyme reduces production. The liver can then remove more LDL from the blood over time.','Unexplained muscle pain or weakness can signal muscle injury and needs prompt evaluation.','Less cholesterol made']
 },
 examples:[
 {ids:['lisinopril','losartan'],title:'Two blocks on the same pathway',why:'Both reduce signaling through the renin–angiotensin system. Combining them raises the risk of low blood pressure, high potassium and acute kidney injury compared with either alone.',check:'Review the blood pressure trend, potassium and kidney function. Flag the combination for pharmacist or prescriber review. Dual blockade is generally avoided.',source:'7e297133-669e-4780-a966-c777624e5427'},
 {ids:['amlodipine','simvastatin'],title:'Higher statin exposure',why:'Amlodipine can increase exposure to simvastatin, increasing the risk of muscle injury. This pair has a specific dose restriction.',check:'Look for new muscle pain or weakness. Verify the regimen against the label with a pharmacist. Do not generalize this restriction to every statin.',source:'d09f88b5-b95f-4315-9b75-c09ce3d94397'}
 ]
};
export function studyPair(a,b){
 return pharmaLibrary.examples.find(x=>a!==b && x.ids.includes(a) && x.ids.includes(b)) ?? null;
}
