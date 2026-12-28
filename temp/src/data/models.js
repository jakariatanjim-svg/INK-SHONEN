// Vehicle models and material table, loaded from the JSON files in assets/models.
// Vite bundles these JSON files, so the game gets the same data as before.
import materials from '../../assets/models/materials.json';
import car00 from '../../assets/models/00-gt-coupe.json';
import car01 from '../../assets/models/01-supercar.json';
import car02 from '../../assets/models/02-luxury-sedan.json';
import car03 from '../../assets/models/03-sports-sedan.json';
import car04 from '../../assets/models/04-suv.json';
import car05 from '../../assets/models/05-fastback.json';
import car06 from '../../assets/models/06-off-road-jeep.json';
import car07 from '../../assets/models/07-pickup.json';
import car08 from '../../assets/models/08-police-car.json';
import car09 from '../../assets/models/09-taxi.json';
import car10 from '../../assets/models/10-sports-bike.json';
import car11 from '../../assets/models/11-naked-bike.json';
import car12 from '../../assets/models/12-cruiser.json';
import car13 from '../../assets/models/13-dirt-bike.json';
import car14 from '../../assets/models/14-scooter.json';
import car15 from '../../assets/models/15-touring-bike.json';
import car16 from '../../assets/models/16-seven-seat-suv.json';
import car17 from '../../assets/models/17-custom-suv.json';
import car18 from '../../assets/models/18-drift-coupe.json';
import car19 from '../../assets/models/19-city-hatchback.json';
import car20 from '../../assets/models/20-microbus.json';
import car21 from '../../assets/models/21-classic-sedan.json';
import car22 from '../../assets/models/22-supersport-400.json';
import car23 from '../../assets/models/23-faired-sport-155.json';
import car24 from '../../assets/models/24-streetfighter-150.json';
import car25 from '../../assets/models/25-commuter-125.json';
import car26 from '../../assets/models/26-tank.json';
import car27 from '../../assets/models/27-helicopter.json';
import car28 from '../../assets/models/28-airliner.json';
import car29 from '../../assets/models/29-fighter-jet.json';

export const vehicleModels = [
  car00, car01, car02, car03, car04, car05, car06, car07, car08, car09,
  car10, car11, car12, car13, car14, car15, car16, car17, car18, car19,
  car20, car21, car22, car23, car24, car25, car26, car27, car28, car29,
];

export default { mats: materials, v: vehicleModels };
