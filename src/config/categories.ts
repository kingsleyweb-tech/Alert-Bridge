import type { CategoryConfig, CategoryId } from '@/types';

/**
 * Default emergency categories. The super administrator can edit names, descriptions
 * and activation in the demo; the edited copy lives in the store.
 * `fields` are category-specific questions asked in step 2 of the report form.
 * `orgTypes` drives demonstration routing to organisations.
 */
export const DEFAULT_CATEGORIES: CategoryConfig[] = [
  {
    id: 'road_accident',
    name: 'Road Accident',
    short: 'Road',
    description: 'Collisions, vehicles off the road, pedestrians struck or vehicles trapped.',
    guidance: [
      'Move to a safe position away from traffic before doing anything else.',
      'Switch on hazard lights and place a warning triangle if it is safe to do so.',
      'Do not move injured people unless there is an immediate danger such as fire.',
      'Note vehicle registrations, the direction of travel and the nearest landmark.',
    ],
    active: true,
    orgTypes: ['police', 'ambulance', 'fire'],
    fields: [
      { key: 'vehicles', label: 'Number of vehicles involved', type: 'number', placeholder: 'e.g. 2' },
      { key: 'vehicleTypes', label: 'Vehicle types', type: 'select', options: ['Car', 'Trotro / minibus', 'Motorbike / Okada', 'Truck / articulator', 'Bus', 'Tricycle', 'Mixed'] },
      { key: 'trapped', label: 'Is anyone trapped in a vehicle?', type: 'yesno' },
      { key: 'roadBlocked', label: 'Is the road blocked?', type: 'yesno' },
    ],
  },
  {
    id: 'fire',
    name: 'Fire',
    short: 'Fire',
    description: 'Building, market, vehicle, bush or electrical fires and smoke incidents.',
    guidance: [
      'Leave the building immediately and stay out. Do not go back for belongings.',
      'Close doors behind you if you can do so safely to slow the spread of fire.',
      'If there is smoke, stay low where the air is clearer.',
      'Do not use water on electrical or cooking-gas fires.',
    ],
    active: true,
    orgTypes: ['fire', 'ambulance'],
    fields: [
      { key: 'structure', label: 'What is on fire?', type: 'select', options: ['Residential building', 'Market / shops', 'Office / commercial', 'Vehicle', 'Bush / farmland', 'Fuel station / gas', 'Other'] },
      { key: 'floors', label: 'Number of floors affected', type: 'number', placeholder: 'e.g. 1' },
      { key: 'peopleInside', label: 'Are people still inside?', type: 'yesno' },
      { key: 'hazards', label: 'Known hazards nearby', type: 'text', placeholder: 'Gas cylinders, fuel, chemicals…' },
    ],
  },
  {
    id: 'medical',
    name: 'Medical Emergency',
    short: 'Medical',
    description: 'Serious illness, injury, collapse, breathing difficulty or childbirth complications.',
    guidance: [
      'Check the scene is safe before approaching the person.',
      'Check whether the person is responsive and breathing.',
      'Keep the person warm and still. Do not give food or drink.',
      'Note any medication, allergies or conditions you know about.',
    ],
    active: true,
    orgTypes: ['ambulance'],
    fields: [
      { key: 'conscious', label: 'Is the patient conscious?', type: 'yesno' },
      { key: 'breathing', label: 'Is the patient breathing normally?', type: 'yesno' },
      { key: 'ageGroup', label: 'Patient age group', type: 'select', options: ['Infant', 'Child', 'Adult', 'Older adult', 'Unknown'] },
      { key: 'condition', label: 'Main symptom or condition', type: 'text', placeholder: 'e.g. chest pain, heavy bleeding' },
    ],
  },
  {
    id: 'crime',
    name: 'Crime / Security',
    short: 'Security',
    description: 'Robbery, assault, break-ins, threats to public safety or suspicious activity.',
    guidance: [
      'Your safety comes first. Do not confront suspects.',
      'Move to a safe location before reporting if you can.',
      'Note descriptions of people and vehicles, and the direction they went.',
      'Do not touch or move anything that could be evidence.',
    ],
    active: true,
    orgTypes: ['police'],
    fields: [
      { key: 'ongoing', label: 'Is the incident still happening?', type: 'yesno' },
      { key: 'weapons', label: 'Were weapons seen?', type: 'yesno' },
      { key: 'suspects', label: 'Number of suspects', type: 'number', placeholder: 'If known' },
      { key: 'suspectDescription', label: 'Suspect or vehicle description', type: 'text', placeholder: 'Clothing, vehicle, direction of travel' },
    ],
  },
  {
    id: 'missing_person',
    name: 'Missing Person',
    short: 'Missing',
    description: 'A child, older person or vulnerable adult who cannot be located.',
    guidance: [
      'Search the immediate area and places the person often goes.',
      'Gather a recent photo and a description of clothing.',
      'Note when and where the person was last seen.',
      'Keep your phone available for follow-up contact.',
    ],
    active: true,
    orgTypes: ['police'],
    fields: [
      { key: 'personName', label: 'Name of missing person', type: 'text' },
      { key: 'age', label: 'Age', type: 'number' },
      { key: 'lastSeen', label: 'Where were they last seen?', type: 'text' },
      { key: 'clothing', label: 'Clothing description', type: 'text' },
    ],
  },
  {
    id: 'flooding',
    name: 'Flooding',
    short: 'Flood',
    description: 'Flash floods, rising water, blocked drains or people trapped by water.',
    guidance: [
      'Move to higher ground immediately.',
      'Do not walk or drive through flood water. Even shallow moving water is dangerous.',
      'Switch off electricity at the mains if it is safe to do so.',
      'Stay away from drains, gutters and bridges over fast-moving water.',
    ],
    active: true,
    orgTypes: ['disaster', 'fire'],
    fields: [
      { key: 'waterLevel', label: 'Approximate water level', type: 'select', options: ['Ankle', 'Knee', 'Waist', 'Chest or higher', 'Unknown'] },
      { key: 'trappedPeople', label: 'Are people trapped by water?', type: 'yesno' },
      { key: 'homesAffected', label: 'Homes affected (estimate)', type: 'number' },
      { key: 'rising', label: 'Is the water still rising?', type: 'yesno' },
    ],
  },
  {
    id: 'natural_disaster',
    name: 'Natural Disaster',
    short: 'Disaster',
    description: 'Landslides, windstorms, earth tremors and similar natural events.',
    guidance: [
      'Move away from damaged buildings, walls and power lines.',
      'Do not enter collapsed structures. Wait for trained rescuers.',
      'If you are trapped, tap on pipes or walls so rescuers can find you.',
      'Follow instructions from authorised disaster-management officials.',
    ],
    active: true,
    orgTypes: ['disaster', 'fire', 'military'],
    fields: [
      { key: 'eventType', label: 'Type of event', type: 'select', options: ['Landslide', 'Windstorm', 'Earth tremor', 'Other'] },
      { key: 'structuresAffected', label: 'Structures affected (estimate)', type: 'number' },
      { key: 'peopleTrapped', label: 'Are people trapped?', type: 'yesno' },
      { key: 'accessBlocked', label: 'Is road access blocked?', type: 'yesno' },
    ],
  },
  {
    id: 'building_collapse',
    name: 'Building Collapse',
    short: 'Collapse',
    description: 'Collapsed or collapsing buildings, walls, roofs and other structures.',
    guidance: [
      'Move well away from the structure. Further collapse is common.',
      'Do not climb onto rubble or try to lift heavy debris yourself.',
      'If you hear people trapped, note where the sound comes from and tell responders.',
      'Keep the access road clear for rescue vehicles.',
    ],
    active: true,
    orgTypes: ['fire', 'ambulance', 'disaster'],
    fields: [
      { key: 'structureType', label: 'Type of structure', type: 'select', options: ['Storey building', 'Single-storey house', 'Wall or fence', 'Market shed or roof', 'Building under construction', 'Other'] },
      { key: 'peopleTrapped', label: 'Are people trapped?', type: 'yesno' },
      { key: 'gasOrPower', label: 'Is there a gas leak or exposed power cable?', type: 'yesno' },
    ],
  },
  {
    id: 'other',
    name: 'Other Emergency',
    short: 'Other',
    description: 'Any other urgent situation that puts people or property at risk.',
    guidance: [
      'Keep yourself and others away from the danger.',
      'Describe clearly what you can see and hear.',
      'Give the most precise location you can, including landmarks.',
    ],
    active: true,
    orgTypes: ['police'],
    fields: [{ key: 'hazardType', label: 'What kind of hazard is it?', type: 'text', placeholder: 'e.g. fallen power line, gas leak' }],
  },
];

export const CATEGORY_IDS = DEFAULT_CATEGORIES.map((c) => c.id) as CategoryId[];
