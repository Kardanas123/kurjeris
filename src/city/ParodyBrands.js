'use strict'
const parodyBrands=[
 [/maxima/i,'MINIMA','#16458c','#ff5142'],[/rimi/i,'RIMA','#c32236','#fff'],
 [/norfa/i,'MORFA','#168248','#fff'],[/lidl/i,'DIDL','#11479c','#ffdc25'],
 [/\biki\b/i,'VISO','#077d47','#ffe230'],[/omniva/i,'OMNI-BOX','#f56818','#fff'],
 [/lp[ -]?express|lietuvos paštas/i,'LT-BOX','#ffd323','#24282d'],[/dpd/i,'BPD','#cc143c','#fff'],
 [/.*/,'PARDUOTUVĖ','#253949','#fff']
]
function cityBrand(t){
 return parodyBrands.findIndex(([re])=>re.test((t.brand||'')+' '+(t.name||'')))
}
