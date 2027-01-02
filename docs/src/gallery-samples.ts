// The pictures and the server of the example in "Gallery".
import Accessibility from "carbon-pictograms-svelte/lib/Accessibility.svelte";
import AirConditioner from "carbon-pictograms-svelte/lib/AirConditioner.svelte";
import Apartment from "carbon-pictograms-svelte/lib/Apartment.svelte";
import Calendar from "carbon-pictograms-svelte/lib/Calendar.svelte";
import ConstructionWorker from "carbon-pictograms-svelte/lib/ConstructionWorker.svelte";
import Contract from "carbon-pictograms-svelte/lib/Contract.svelte";
import CreditCard from "carbon-pictograms-svelte/lib/CreditCard.svelte";
import CustomerService from "carbon-pictograms-svelte/lib/CustomerService.svelte";
import DeliveryTruck from "carbon-pictograms-svelte/lib/DeliveryTruck.svelte";
import Electric from "carbon-pictograms-svelte/lib/Electric.svelte";
import ElectricCar from "carbon-pictograms-svelte/lib/ElectricCar.svelte";
import ElectricCharge from "carbon-pictograms-svelte/lib/ElectricCharge.svelte";
import EnergyCrisis from "carbon-pictograms-svelte/lib/EnergyCrisis.svelte";
import Envelope from "carbon-pictograms-svelte/lib/Envelope.svelte";
import Faucet from "carbon-pictograms-svelte/lib/Faucet.svelte";
import FinancialGain from "carbon-pictograms-svelte/lib/FinancialGain.svelte";
import FireAlarm from "carbon-pictograms-svelte/lib/FireAlarm.svelte";
import FireExtinguisher from "carbon-pictograms-svelte/lib/FireExtinguisher.svelte";
import FrozenPipe from "carbon-pictograms-svelte/lib/FrozenPipe.svelte";
import GreenEnergy from "carbon-pictograms-svelte/lib/GreenEnergy.svelte";
import Handshake from "carbon-pictograms-svelte/lib/Handshake.svelte";
import HomeFront from "carbon-pictograms-svelte/lib/HomeFront.svelte";
import HomeGarage from "carbon-pictograms-svelte/lib/HomeGarage.svelte";
import HomeProfile from "carbon-pictograms-svelte/lib/HomeProfile.svelte";
import Hurricane from "carbon-pictograms-svelte/lib/Hurricane.svelte";
import Invoice from "carbon-pictograms-svelte/lib/Invoice.svelte";
import Lightning from "carbon-pictograms-svelte/lib/Lightning.svelte";
import Location from "carbon-pictograms-svelte/lib/Location.svelte";
import Luggage from "carbon-pictograms-svelte/lib/Luggage.svelte";
import Meter from "carbon-pictograms-svelte/lib/Meter.svelte";
import MobileChat from "carbon-pictograms-svelte/lib/MobileChat.svelte";
import PowerOn from "carbon-pictograms-svelte/lib/PowerOn.svelte";
import Price from "carbon-pictograms-svelte/lib/Price.svelte";
import Question from "carbon-pictograms-svelte/lib/Question.svelte";
import RainyHeavy from "carbon-pictograms-svelte/lib/RainyHeavy.svelte";
import Receipt from "carbon-pictograms-svelte/lib/Receipt.svelte";
import Shower from "carbon-pictograms-svelte/lib/Shower.svelte";
import Snow from "carbon-pictograms-svelte/lib/Snow.svelte";
import SolarField from "carbon-pictograms-svelte/lib/SolarField.svelte";
import SolarPanel from "carbon-pictograms-svelte/lib/SolarPanel.svelte";
import Sunny from "carbon-pictograms-svelte/lib/Sunny.svelte";
import Telephone from "carbon-pictograms-svelte/lib/Telephone.svelte";
import TemperatureHigh from "carbon-pictograms-svelte/lib/TemperatureHigh.svelte";
import TemperatureLow from "carbon-pictograms-svelte/lib/TemperatureLow.svelte";
import Tools from "carbon-pictograms-svelte/lib/Tools.svelte";
import Warning_01 from "carbon-pictograms-svelte/lib/Warning_01.svelte";
import Washer from "carbon-pictograms-svelte/lib/Washer.svelte";
import WindPower from "carbon-pictograms-svelte/lib/WindPower.svelte";
import Windy from "carbon-pictograms-svelte/lib/Windy.svelte";
import WirelessHome from "carbon-pictograms-svelte/lib/WirelessHome.svelte";

export interface Picture {
  id: string;
  text: string;
  topic: string;
  words: string;
  at: string;
  by: string;
  component: typeof Meter;
  places: { kind: string; text: string }[];
}

const NORA = "Nora Lindqvist";
const SAM = "Sam Whitfield";
const PRIYA = "Priya Raman";

export const topics = [
  { id: "", text: "All topics" },
  { id: "bills", text: "Bills" },
  { id: "power", text: "Power" },
  { id: "home", text: "At home" },
  { id: "safety", text: "Faults and safety" },
  { id: "weather", text: "Weather" },
  { id: "help", text: "Help" },
];

/** Where a picture is used: the kind, the name, and the pictures in it. */
const places: [string, string, string][] = [
  ["Letter", "Your yearly bill", "bill receipt meter due-date"],
  [
    "Letter",
    "Your new meter is coming",
    "meter technician due-date house apartment-building",
  ],
  ["Letter", "New prices from April 1", "price price-rise contract due-date"],
  ["Letter", "Payment reminder", "bill card-payment due-date warning"],
  ["Letter", "Moving out", "moving-out contract meter house"],
  ["Letter", "Get ready for winter", "frozen-pipe snow cold dripping-faucet"],
  ["Letter", "Planned power cut", "power-cut technician due-date"],
  ["App", "Bills", "bill receipt card-payment due-date"],
  [
    "App",
    "Report a fault",
    "power-cut frozen-pipe dripping-faucet smoke-alarm technician",
  ],
  ["App", "Charge at home", "electric-car charging-station garage"],
  [
    "App",
    "Your usage",
    "washing-machine shower air-conditioner smart-home plug",
  ],
  ["App", "Help", "agent phone chat question"],
  [
    "Website",
    "Pipes in cold weather",
    "frozen-pipe cold dripping-faucet repair",
  ],
  ["Website", "After a storm", "thunderstorm hurricane wind power-cut warning"],
  ["Website", "Solar for your roof", "solar-panel sun farmhouse"],
  [
    "Website",
    "Where our power comes from",
    "solar-park wind-turbine green-power",
  ],
  ["Website", "Where we deliver", "service-area house apartment-building"],
];

const pictures = (
  [
    [Invoice, "bill", "Bill", "bills", "2026-03-09", NORA, "invoice pay money"],
    [Receipt, "receipt", "Receipt", "bills", "2026-03-09", NORA, "paid proof"],
    [
      CreditCard,
      "card-payment",
      "Card payment",
      "bills",
      "2026-03-09",
      NORA,
      "credit debit pay",
    ],
    [
      Calendar,
      "due-date",
      "Due date",
      "bills",
      "2026-03-10",
      NORA,
      "calendar day appointment",
    ],
    [
      Contract,
      "contract",
      "Contract",
      "bills",
      "2026-03-10",
      SAM,
      "paper sign terms",
    ],
    [
      Envelope,
      "letter",
      "Letter",
      "bills",
      "2026-03-10",
      SAM,
      "envelope mail post",
    ],
    [
      FinancialGain,
      "price-rise",
      "Price rise",
      "bills",
      "2026-08-21",
      PRIYA,
      "chart more cost increase",
    ],
    [
      Price,
      "price",
      "Price",
      "bills",
      "2026-08-21",
      PRIYA,
      "tag tariff rate cost",
    ],
    [
      Meter,
      "meter",
      "Meter",
      "power",
      "2026-03-09",
      NORA,
      "reading dial usage",
    ],
    [
      Electric,
      "plug",
      "Plug",
      "power",
      "2026-03-09",
      NORA,
      "socket cable electricity",
    ],
    [
      ElectricCar,
      "electric-car",
      "Electric car",
      "power",
      "2026-05-18",
      SAM,
      "vehicle charge drive",
    ],
    [
      ElectricCharge,
      "charging-station",
      "Charging station",
      "power",
      "2026-05-18",
      SAM,
      "car wallbox pump",
    ],
    [
      SolarPanel,
      "solar-panel",
      "Solar panel",
      "power",
      "2026-06-02",
      PRIYA,
      "roof sun photovoltaic",
    ],
    [
      SolarField,
      "solar-park",
      "Solar park",
      "power",
      "2026-06-02",
      PRIYA,
      "field sun plant",
    ],
    [
      WindPower,
      "wind-turbine",
      "Wind turbine",
      "power",
      "2026-06-02",
      PRIYA,
      "windmill plant",
    ],
    [
      GreenEnergy,
      "green-power",
      "Green power",
      "power",
      "2026-06-02",
      PRIYA,
      "renewable plant leaf",
    ],
    [
      EnergyCrisis,
      "power-cut",
      "Power cut",
      "power",
      "2026-09-14",
      NORA,
      "outage blackout failure",
    ],
    [
      PowerOn,
      "power-on",
      "Power on",
      "power",
      "2026-09-14",
      NORA,
      "button start switch",
    ],
    [HomeFront, "house", "House", "home", "2026-03-09", SAM, "home building"],
    [
      Apartment,
      "apartment-building",
      "Apartment building",
      "home",
      "2026-03-09",
      SAM,
      "flat block tenants",
    ],
    [
      HomeProfile,
      "farmhouse",
      "Farmhouse",
      "home",
      "2026-06-03",
      SAM,
      "home country veranda",
    ],
    [
      HomeGarage,
      "garage",
      "Garage",
      "home",
      "2026-05-18",
      SAM,
      "car home parking",
    ],
    [
      Washer,
      "washing-machine",
      "Washing machine",
      "home",
      "2026-07-07",
      PRIYA,
      "laundry appliance",
    ],
    [Shower, "shower", "Shower", "home", "2026-07-07", PRIYA, "bath hot water"],
    [
      Faucet,
      "dripping-faucet",
      "Dripping faucet",
      "home",
      "2026-07-07",
      PRIYA,
      "tap water leak sink",
    ],
    [
      AirConditioner,
      "air-conditioner",
      "Air conditioner",
      "home",
      "2026-07-08",
      PRIYA,
      "cooling summer appliance",
    ],
    [
      WirelessHome,
      "smart-home",
      "Smart home",
      "home",
      "2026-07-08",
      PRIYA,
      "wifi network devices",
    ],
    [
      Luggage,
      "moving-out",
      "Moving out",
      "home",
      "2026-04-27",
      SAM,
      "suitcase move new address",
    ],
    [
      FrozenPipe,
      "frozen-pipe",
      "Frozen pipe",
      "safety",
      "2026-11-12",
      NORA,
      "ice burst winter leak",
    ],
    [
      Warning_01,
      "warning",
      "Warning",
      "safety",
      "2026-03-10",
      NORA,
      "danger alert triangle",
    ],
    [
      FireAlarm,
      "smoke-alarm",
      "Smoke alarm",
      "safety",
      "2026-10-05",
      NORA,
      "fire detector noise",
    ],
    [
      FireExtinguisher,
      "fire-extinguisher",
      "Fire extinguisher",
      "safety",
      "2026-10-05",
      NORA,
      "flames emergency",
    ],
    [
      Lightning,
      "thunderstorm",
      "Thunderstorm",
      "weather",
      "2026-09-14",
      SAM,
      "lightning cloud strike",
    ],
    [
      Hurricane,
      "hurricane",
      "Hurricane",
      "weather",
      "2026-09-14",
      SAM,
      "storm cyclone",
    ],
    [Snow, "snow", "Snow", "weather", "2026-11-12", SAM, "winter cloud cold"],
    [
      RainyHeavy,
      "heavy-rain",
      "Heavy rain",
      "weather",
      "2026-11-12",
      SAM,
      "flood cloud wet",
    ],
    [Sunny, "sun", "Sun", "weather", "2026-06-03", PRIYA, "summer clear day"],
    [
      TemperatureLow,
      "cold",
      "Cold",
      "weather",
      "2026-11-12",
      SAM,
      "thermometer winter frost",
    ],
    [
      TemperatureHigh,
      "heat",
      "Heat",
      "weather",
      "2026-07-08",
      PRIYA,
      "thermometer summer hot",
    ],
    [Windy, "wind", "Wind", "weather", "2026-09-14", SAM, "gust storm"],
    [
      CustomerService,
      "agent",
      "Call center agent",
      "help",
      "2026-03-11",
      NORA,
      "support headset person",
    ],
    [
      Telephone,
      "phone",
      "Phone",
      "help",
      "2026-03-11",
      NORA,
      "call telephone number",
    ],
    [
      MobileChat,
      "chat",
      "Chat in the app",
      "help",
      "2026-03-11",
      NORA,
      "message mobile",
    ],
    [
      Question,
      "question",
      "Question",
      "help",
      "2026-03-11",
      NORA,
      "help faq mark",
    ],
    [
      Handshake,
      "agreement",
      "Agreement",
      "help",
      "2026-04-27",
      SAM,
      "handshake deal welcome",
    ],
    [
      ConstructionWorker,
      "technician",
      "Technician",
      "help",
      "2026-04-28",
      SAM,
      "worker helmet visit person",
    ],
    [Tools, "repair", "Repair", "help", "2026-04-28", SAM, "tools wrench fix"],
    [
      DeliveryTruck,
      "delivery",
      "Delivery",
      "help",
      "2026-04-28",
      SAM,
      "truck van parcel",
    ],
    [
      Location,
      "service-area",
      "Service area",
      "help",
      "2026-04-28",
      SAM,
      "map pin place address",
    ],
    [
      Accessibility,
      "accessible",
      "Accessible service",
      "help",
      "2026-12-03",
      PRIYA,
      "disability person access",
    ],
  ] as const
)
  .map(([component, id, text, topic, at, by, words]): Picture => ({
    component,
    id,
    text,
    topic,
    at,
    by,
    words,
    places: places
      .filter(([, , ids]) => ids.split(" ").includes(id))
      .map(([kind, text]) => ({ kind, text })),
  }))
  .sort((a, b) => a.text.localeCompare(b.text, "en"));

/**
 * Fails without a network, as your request does. For a slow answer, run
 * `sessionStorage.delay = 3000` in the console.
 */
export async function fetchPictures(): Promise<Picture[]> {
  await new Promise((resolve) => {
    setTimeout(resolve, Number(sessionStorage.getItem("delay") ?? 200));
  });
  if (!navigator.onLine) throw new Error("No network");
  return pictures;
}
