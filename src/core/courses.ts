// The lessons for countries and US states: neighbours together, a few at a time, each with a true fact about where they sit.
import type { Lesson } from './lessons'

// title | ids | clue. A line starting with # begins a new part of the world.
const WORLD = `
# Africa
The north coast|ma dz tn ly eg|The north coast, west to east.
Below the north coast|mr ml ne td sd|The next row down, west to east.
The west tip|sn gm gw gn|Gambia sits inside Senegal.
Round the corner|sl lr ci gh|Along the coast after Guinea, west to east.
Up to Nigeria|bf tg bj ng|Togo, then Benin: two thin strips beside Nigeria.
Down the coast|cm gq ga cg|Cameroon, Gabon and the Congo run down the coast.
The middle|cf cd ss|DR Congo is the big one, right in the middle.
Lake Victoria|ug rw bi ke tz|Uganda, Kenya and Tanzania share Lake Victoria.
The Horn of Africa|er dj et so|Ethiopia touches the other three, but not the sea.
Coast to coast|ao zm mw mz|A belt right across, west to east.
Above South Africa|na bw zw|Three in a row, west to east.
The south|za ls sz|Lesotho sits inside South Africa.
Indian Ocean islands|mg km sc mu|Madagascar is the big one.
Atlantic islands|cv st gq|Cape Verde and São Tomé are islands off the west coast.
# Europe
The south-west|pt es ad fr mc|Andorra sits between Spain and France.
The north-west islands|gb ie is|Iceland is the one far out, near the Arctic.
The low countries|nl be lu de|Luxembourg sits between Belgium, France and Germany.
The Alps|ch li at|Liechtenstein sits between Switzerland and Austria.
Italy and inside it|it sm va mt|San Marino and Vatican City sit inside Italy.
The north|dk no se fi|Norway, Sweden and Finland run west to east.
The Baltic three|ee lv lt|Top to bottom, in alphabetical order.
The centre|pl cz sk hu|Poland on top. Czechia and Slovakia sit side by side.
The east|by ua md ru|Moldova sits between Romania and Ukraine.
Beside the Adriatic|si hr ba rs|Croatia wraps around Bosnia and Herzegovina.
Above Greece|me xk al mk|Four small ones between Serbia and Greece.
Down to Greece|ro bg gr|Top to bottom: Romania, Bulgaria, Greece.
# Asia
Turkey's corner|tr cy sy lb|Cyprus is the island below Turkey.
Beside the Mediterranean|il ps jo iq|Jordan sits between Israel and Iraq.
Arabia|sa ye om|Yemen and Oman fill the bottom of Arabia.
Down the Gulf|kw bh qa ae|Along the Gulf coast, top to bottom.
The Caucasus|ge am az|Between the Black Sea and the Caspian Sea.
Iran to Pakistan|ir af pk|Three in a row, west to east.
The Stans|kz uz tm kg tj|Kazakhstan is the giant on top.
India's south|in lk mv|Sri Lanka and the Maldives sit below India.
India's neighbours|np bt bd|All three touch India.
China and around|mn cn kp kr|Mongolia sits between Russia and China.
East coast islands|jp tw ph|Down the coast, top to bottom.
The peninsula|mm th la kh vn|Myanmar is furthest west, Vietnam furthest east.
Down to Indonesia|my sg bn id tl|Singapore sits at Malaysia's southern tip.
# Americas
The north|ca us mx|Top to bottom: Canada, United States, Mexico.
Below Mexico|gt bz sv hn|Guatemala and Belize both touch Mexico.
The thin part|ni cr pa|Top to bottom, ending at Colombia.
The big islands|cu bs jm ht do|Haiti and the Dominican Republic share an island.
Small islands, top|kn ag dm|Down the chain, top to bottom.
Small islands, bottom|lc bb vc gd tt|The chain ends at Trinidad, just off Venezuela.
Top of South America|co ve gy sr|Along the north coast, west to east.
The west side|ec pe bo cl|Bolivia has no coast. The other three do.
The south-east|br py uy ar|Uruguay sits between Brazil and Argentina.
# Oceania
The big three|au nz pg|Papua New Guinea sits just above Australia.
The chain|sb vu fj|From Papua New Guinea, west to east.
Around Samoa|tv ws to|Tonga sits below Samoa.
The northern islands|pw fm nr mh ki|Palau, Micronesia, Marshall Islands: west to east.
`
const STATES = `
# West
The Pacific|washington oregon california alaska hawaii|The only five states that touch the Pacific.
The four corners|utah colorado new-mexico arizona|These four meet at a single point.
The north-west|nevada idaho montana wyoming|Idaho, Montana and Wyoming all touch each other.
# Midwest
The stack|north-dakota south-dakota nebraska kansas|Top to bottom: two Dakotas, Nebraska, Kansas.
The next stack|minnesota iowa missouri|Top to bottom, just east of the first stack.
The Great Lakes|wisconsin illinois michigan indiana ohio|Michigan is in two pieces, split by the lakes.
# South
Around Texas|texas oklahoma arkansas louisiana|Oklahoma sits on top of Texas.
Side by side|mississippi alabama tennessee kentucky|Mississippi and Alabama sit under Tennessee.
Up from Florida|florida georgia south-carolina north-carolina|Up the Atlantic coast, bottom to top.
The upper south|virginia west-virginia maryland delaware|West Virginia has no coast. The other three do.
# Northeast
The top corner|maine new-hampshire vermont|Maine touches only one state: New Hampshire.
Around Boston|massachusetts connecticut rhode-island|Connecticut and Rhode Island sit below Massachusetts.
New York and below|new-york new-jersey pennsylvania|New York touches the other two.
`
function read(table: string, id: (s: string) => string): Lesson[] {
  let part = ''
  return table.trim().split('\n').flatMap((l) => {
    if (l[0] === '#') { part = l.slice(2); return [] }
    const [title, ids, clue] = l.split('|')
    return [{ title, ids: ids.split(' ').map(id), clue, part }]
  })
}
export const WORLD_LESSONS = read(WORLD, (s) => s)
export const STATE_LESSONS = read(STATES, (s) => `us-${s}`)
