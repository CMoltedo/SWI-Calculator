/* Globals */
let calcManiSheet;	const current = 1; // module inputs are named Input_M1_<id>
// Format a number with thousands separators (e.g. 1234567 -> "1,234,567")
function Fmt(n){ const v = Number(n); if (n === "" || n === null || n === undefined || isNaN(v)) { return n; } return v.toLocaleString('en-US', { maximumFractionDigits: 2 }); }
// Same as Fmt, but shows an explicit sign for non-zero values (e.g. "+1,200" / "-350")
function FmtSigned(n){ const v = Number(n); return (v > 0 ? "+" : "") + Fmt(v); }
// Module sections: each module is listed in exactly one section, chosen by its Type (5 = Storage, 6 = Habitat).
// This only changes where a module is displayed. Inputs keep their ids (Input_M1_<id>) and classes,
// so the calculation and export codes don't care which section a module lives in.
const ModuleSections = [
	{ select: 'ProductionModules', table: '#ProductionContent', placeholder: 'Select Module',         match: m => m.Type !== 5 && m.Type !== 6 },
	{ select: 'StorageModules',    table: '#StorageContent',    placeholder: 'Select Storage Module', match: m => m.Type === 5 },
	{ select: 'HabitatModules',    table: '#HabitatContent',    placeholder: 'Select Habitat Module', match: m => m.Type === 6 }
];
const ModuleTables = ModuleSections.map(sec => sec.table).join(', ');
$(document).ready(function() {
	$('#SortContainer').on('change', '.Sort', SelectSort);
	SelectOptions(Ships, 'SolidMiners', ' ', 'id', 'Solid', 'id', 0, 'Alphabet', 'Ascending', 'Solid Miner', 'Storage', 2);
	SelectOptions(Ships, 'LiquidMiners', ' ', 'id', 'Liquid', 'id', 0, 'Alphabet', 'Ascending', 'Gas Miner', 'Storage', 3);
	SelectSort(); // fills the three module dropdowns
	SelectOptions(Style, 'StylePref', ' ', 'id', 'Pref', 'id', 0, 'Alphabet', 'Ascending', '', '', '');
	SelectOptions(Jumps, 'IceJumps', ' ', 'id', 'Ij', 'id', 0, 'Alphabet', 'Ascending', 'Ice', '', '');
	SelectOptions(Jumps, 'OreJumps', ' ', 'id', 'Oj', 'id', 0, 'Alphabet', 'Ascending', 'Ore', '', '');
	SelectOptions(Jumps, 'SiliconJumps', ' ', 'id', 'Sj', 'id', 0, 'Alphabet', 'Ascending', 'Sil', '', '');
	SelectOptions(Jumps, 'RhydoniumJumps', ' ', 'id', 'Rj', 'id', 0, 'Alphabet', 'Ascending', 'Rhy', '', '');
	SelectOptions(Jumps, 'MethaneJumps', ' ', 'id', 'Mj', 'id', 0, 'Alphabet', 'Ascending', 'Met', '', '');
	SelectOptions(Jumps, 'HeliumJumps', ' ', 'id', 'Hj', 'id', 0, 'Alphabet', 'Ascending', 'Hel', '', '');
	SelectOptions(Jumps, 'TibJumps', ' ', 'id', 'Tj', 'id', 0, 'Alphabet', 'Ascending', 'Tib', '', '');
	
	//note to self, dont move.
	var FuncMapping = {"Name": 0, "Tier": 1, "Type": 2, "Style": 3 };
	function filterAndSortTable(){
		var FuncSortA = $('#SimpleSorterA').val(); var FuncSortIndex = FuncMapping[FuncSortA];
		var sortOrderRaw = $('#SimpleSorterB').val(); var sortOrder = (sortOrderRaw.toLowerCase() === "ascending") ? "asc" : "desc";
		$(ModuleTables).children('tbody').each(function(){
		var $FuncTar = $(this);
		var sortedRows = $FuncTar.children('tr').toArray().sort(function(a, b) {
		var $cellA = $(a).find('td').eq(FuncSortIndex); var $cellB = $(b).find('td').eq(FuncSortIndex);
		var valA = $cellA.text().trim(); var valB = $cellB.text().trim();
		if ($.isNumeric(valA) && $.isNumeric(valB)) {
			return sortOrder === "asc"
			? parseFloat(valA) - parseFloat(valB)
			: parseFloat(valB) - parseFloat(valA);
		} else {
			return sortOrder === "asc"
			? valA.localeCompare(valB)
			: valB.localeCompare(valA);
		}
		});
	$FuncTar.empty().append(sortedRows);
		});
	}
	Generate();
	$(document).on("change", "#MiningOpt", function(){ if ($('#MiningOpt').is(':checked')) { ShipDisclaimer(); Revealer('', 'id', 'ShipContainer', '1'); } else { Revealer('', 'id', 'ShipContainer'); }});
	$('#SimpleSorterA').on('change', function(){ const selectedValue = $(this).val(); const allowedDataSorts = ['Alphabet', 'Input', 'Options', selectedValue]; $(ModuleTables).each(function(){ const table = $(this); table.find('thead th').each(function(index) { const dataSort = $(this).attr('data-sort'); if(allowedDataSorts.includes(dataSort)){ $(this).show(); table.find(`tbody tr td:nth-child(${index + 1})`).show(); } else { $(this).hide(); table.find(`tbody tr td:nth-child(${index + 1})`).hide(); }});});});
	$('#SortContainer').on('change', '.Sort', filterAndSortTable);
	// Picking a module in any section's dropdown shows its row (or hides it and zeroes it if already shown)
	$('.ModuleSelect').on('change', function(){ const selectedValue = $(this).val(); if (selectedValue) { Revealer(selectedValue, 'id', 'ModId'); $(this).prop('selectedIndex', 0); AutoCalculate(); }});
    $(document).on("click",".SwiBin",function(){$(this.parentElement.parentElement).fadeOut(500);this.parentElement.parentElement.children[4].children[0].value="0"; AutoCalculate();});
	$(document).on("click",".SwiClean",function(){this.parentElement.parentElement.children[4].children[0].value = "0"; AutoCalculate();});
	// Auto-calculate: remember the setting between visits, recalc when a module quantity changes.
	// "change" (not "input") fires on spinner clicks and when a typed value is committed (Enter / leaving the field),
	// so the calculator doesn't rewrite the field mid-typing.
	$('#AutoCalc').prop('checked', localStorage.getItem('AutoCalc') === '1');
	$('#AutoCalc').on('change', function(){ localStorage.setItem('AutoCalc', this.checked ? '1' : '0'); AutoCalculate(); });
	$(ModuleTables).on('change', 'input[type=number]', AutoCalculate);
	$(document).on("change", "#SolidMiners", () => ShipPreview(2, Number($("#SolidMiners").val())));
	$(document).on("change", "#LiquidMiners", () => ShipPreview(3, Number($("#LiquidMiners").val())));
	// Show the result boxes (in their empty state) straight away instead of waiting for the first Calculate.
	// Animations are switched off for this one call so the page doesn't slide/fade in on load.
	$.fx.off = true; CalculateModules(); $.fx.off = false;
});
// Sort Selection
function SelectSort(){ 
	var SimpleSorterA = $('#SimpleSorterA').val();
	var SimpleSorterB = $('#SimpleSorterB').val();
	var GroupBy = (SimpleSorterA != 'Name') ? 1 : 0; // group options under headings unless sorting alphabetically
	ModuleSections.forEach(sec => {
		SelectOptions(Modules.filter(sec.match), sec.select, ' ', 'id', 'ModId', 'id', GroupBy, SimpleSorterA, SimpleSorterB, sec.placeholder, '', '');
	});
}// Generate Select Menu's
function SelectOptions(TarArray, TarField, TarVal1, TarVal2, TarClassA, TarClassB, TarCatahead, TarSort, TarSId, TarExtra, TarFilta, TarFiltb) {
    let TempArray = [...TarArray];
    let OptElements = "";
	let FuncGrabArray; let FuncClass = "";
	let FuncVal; let FuncTitle;
    let currentGroup = null;
	let SwapArray;
	if (TarFilta && TarFilta.length > 0) {
		SwapArray = TempArray.filter(item => item[TarFilta] === TarFiltb);
	} else {
		SwapArray = TempArray;
	}
	const G3 = Lookup["Style"];
    if (TarSId.length > 0) {
        SwapArray = SwapArray.sort((a, b) => {
            if (TarSId === 'Ascending') {
                return a[TarSort] - b[TarSort];
            } else if (TarSId === 'Descending') {
                return b[TarSort] - a[TarSort];
            }
            return 0;
        });
    }
    if (TarExtra.length > 1) {
        OptElements += `<option selected disabled style="display:none;">${TarExtra}</option>`;
    }
    SwapArray.forEach(item => {
		if(TarVal1.length !== 0){
			if(TarVal2 == "id" || TarVal2 == "class" ){
				if(TarVal1 === " "){
					FuncVal = ` value="${item[TarClassB]}"`;
				} else { FuncVal = ` value="${TarVal1} ${item[TarClassB]}"`; }
			} else { FuncVal = ` value="${TarVal1}"`; }
		}
		if(TarClassA.length !== 0){
			if(TarClassA === 'ModId'){ // module dropdowns: tint options by faction
				let G3label = G3[item.Style-1]?.Name || "Unknown Style";
				if(item.Style.length != 0){
						FuncClass = ` class="${TarClassA}${item[TarClassB]} O-${G3label}"`;
				} else { FuncClass = ` class="${TarClassA}${item[TarClassB]}"`; }
			} else { FuncClass = ` class="${TarClassA}${item[TarClassB]}"`; }
		}
		if(TarCatahead != 0){
			if (item[TarSort] !== currentGroup) {
				if (currentGroup !== null) {
					OptElements += `</optgroup>`;
				}
				TarSort = TarSort || '';
				currentGroup = item[TarSort];
				let Indexer;
				if(TarSort !== "Tier"){
					currentGroup = item[TarSort];
					Indexer = currentGroup - 1;
				} else {
					Indexer = currentGroup;
				}
				let FuncGrabArray = Lookup[TarSort];
				let FuncLabel = FuncGrabArray[Indexer].Name;
				OptElements += `<optgroup label="${FuncLabel}">`;
			}
		}
		if(item.Title){
			if(item.Title.length != 0){
				FuncTitle = ' Title='+item.Title+'"';
			} else { FuncTitle = ""; }
		}
        OptElements += `<option${FuncClass}${FuncVal}${FuncTitle}>${item.Name}</option>`;
    });
    if (currentGroup !== null) {OptElements += `</optgroup>`;}
    $('#' + TarField).html(OptElements);
}
function AutoCalculate(){ if ($('#AutoCalc').is(':checked')) { CalculateModules(); } }
function Revealer(Tar, Option1, Option2){
	let Extra1 = "";
	let Extra2 = "";
	if(Option2.length !== 0){ Extra2 = Option2; }
	if(Option1 === "id"){ Extra1 = "#"; } else if(Option1 === "class"){ Extra1 = "Class"; } else { return; }
	if ($(Extra1+Extra2+Tar).is(':visible')) {
		if(Extra2 === "ModId"){
			$("#Input_M"+current+"_" + Tar).val(0);
		}
		$(Extra1+Extra2+Tar).fadeOut(500);
	} else {
		$(Extra1+Extra2+Tar).fadeIn(500);
	}
}
function ShipPreview(TarStorage, TarValue){
	let Iz = Lookup["Size"];
	let Buffer = ""; let TarTarget = "";
	let SwapArray = Ships.find(Item => Item.id === TarValue);
	if(TarStorage === 2){
		Buffer += `<td class="Sol">Solid</td>`; TarTarget = "#PreSolid";
	} else { Buffer += `<td class="Liq">Liquid</td>`; TarTarget = "#PreLiquid"; }
	Buffer += `<td>${SwapArray.Name}</td><td>`+Iz[SwapArray.Size].Name+`</td><td class="Num">${Fmt(SwapArray.Population)}</td><td class="Num">${Fmt(SwapArray.StorageVolume)}</td><td class="Num">${Fmt(SwapArray.Supply)}</td><td class="Num">${Fmt(SwapArray.SpNorm)}</td><td class="Num"><u class="C-H Highlight" title="Spool up time: ${SwapArray.Spool} seconds">${Fmt(SwapArray.SpTrav)}</u></td>`;
	$(TarTarget).empty();
	$(TarTarget).append(Buffer);
}
function Generate(){ //Generate table
let G1;
let G1label;
	Modules.sort(function(a, b) {
		return a.Name.localeCompare(b.Name);
	});
	$.each(Modules, function(index, value) {
		const G1 = Lookup["Type"];
		const G1label = G1[value.Type-1]?.Name || "Unknown Type";
		const G2 = Lookup["Tier"];
		const G2label = G2[value.Tier]?.Name || "Unknown Tier";
		const G3 = Lookup["Style"];
		const G3label = G3[value.Style-1]?.Name || "Unknown Style";
		let FuncAddrow = `<tr title	="${value.Title}" id="ModId${value.id}" data-type="${value.Type}" data-tier="${value.Tier}" data-Style="${value.Style}" style="display: none;"><td>${value.Name}</td><td style="display: none;">`+G2label+`</td><td>`+G1label+`</td><td style="display: none;">`+G3label+`</td><td><input class="z${value.id} ModId${value.id} Inp-Style-${value.Style} Inp-Tier-${value.Tier} Inp-Type-${value.Type}" id="Input_M1_${value.id}" type="number" value="0"></td><td><span class="SwiClean OptSpan" title="Set value to 0">🧹</span><span class="SwiBin OptSpan" title="Set value to 0 and remove">🗑️</span></td></tr>`;		
		$(ModuleSections.find(sec => sec.match(value)).table + ' tbody').append(FuncAddrow);
	});
}
function Resources(){
	let SwapResources = JSON.parse(JSON.stringify(resources));
	let FuncAddRow = "";
	$.each(SwapResources, function(index, value) {
		let FuncAddRow = `<tr id="ResId${value.id}" data-type="${value.Type}" data-tier="${value.Tier}" data-Style="${value.Style}"><td>${value.Name}</td><td style="display: none;" >${value.Tier}</td><td style="display: none;">${value.Type}</td><td style="display: none;" >${value.Style}</td><td>${value.OutVolume}</td>`;
		$('#ResourceContent tbody').append(FuncAddRow);
	});
}
let SwapResources = JSON.parse(JSON.stringify(resources));	//let ModNeed;
function NormalResources(TarA, TarB, TarC){
const Rfilt = Type;
	$('#CalcContent tbody tr').remove();
	for (let RT = 0; RT < Rfilt.length; RT++) {
		let TotC = ""; let TempA = 0;
		let I = 0;
		let Rlabel = Rfilt[RT].Name;
		TotC += `<tr class="rch" id="rch${RT}"><td></td><td>${Rlabel}</td><td></td><td></td><td></td></tr>`;
		let ResCalcArray = SwapResources.filter(Ritem => Ritem.Storage === 1 && Ritem.Type === Rfilt[RT].id);
		ResCalcArray.forEach(Ritems => {
			if (Ritems.InVolume !== 0 || Ritems.OutVolume !== 0) {
				if(Ritems.id === 1){
					TempA = "";
				}
				// InVolume is stored as a negative (consumption), so the difference is Output + Input
				let Diff = Number(Ritems.OutVolume) + Number(Ritems.InVolume);
				let DiffClass = Diff < 0 ? "Num NumNeg" : "Num";
				TotC += `<tr><td title="Tier ${Ritems.Tier}" class="rc${Ritems.Tier}"></td><td>${Ritems.Name}</td><td class="Num">${Fmt(Ritems.InVolume)}</td><td class="Num">${Fmt(Ritems.OutVolume)}</td><td class="${DiffClass}">${FmtSigned(Diff)}</td></tr>`;
				I++;
			}
		});
		if (I !== 0) {
			$(TarA).append(TotC);
			$(TarB + RT).fadeIn(200);
		}
	}
	if ($(TarA).children('tr').length === 0) { $(TarA).append(`<tr class="EmptyRow"><td colspan="5">No resources yet. Add modules and calculate.</td></tr>`); }
	$(TarC).slideDown(350);
}
// Storage resources box: Solid, Liquid, then Container goods, each group ending in a subtotal row.
// Display only: reads SwapResources (already fully calculated), never changes it.
//   Units/hr     raw (solid/liquid): hourly input. Container goods: hourly input + output (both need room).
//   Storage Req  Units/hr x the resource's unit volume.
//   Storage Tot  capacity of the selected storage modules of that kind (summed in CalculateModules).
// Only resources with something moving through them are listed; subtotal rows always show.
function RawResource(TarA, TarB, TarC, Sstorage, Lstorage, Cstorage){
	const Groups = [
		{ storage: 2, label: 'Total Solid',     capacity: Sstorage, units: r => Math.abs(r.InVolume) },
		{ storage: 3, label: 'Total Liquid',    capacity: Lstorage, units: r => Math.abs(r.InVolume) },
		{ storage: 1, label: 'Total Container', capacity: Cstorage, units: r => Math.abs(r.InVolume) + Math.abs(r.OutVolume) }
	];
	let RawBuffer = "";
	Groups.forEach(G => {
		let SumUnits = 0; let SumReq = 0;
		SwapResources.filter(r => r.Storage === G.storage).forEach(r => {
			const Units = G.units(r);
			if (!Units) { return; } // nothing moving: leave it out
			const Req = Math.ceil(Units * (Number(r.StorageVolume) || 0)); // a few resources have no unit volume set
			RawBuffer += `<tr><td>${r.Name}</td><td class="Num">${Fmt(Units)}</td><td class="Num">${Fmt(Req)}</td><td></td></tr>`;
			SumUnits += Units; SumReq += Req;
		});
		RawBuffer += `<tr class="SubTotal"><td><b>${G.label}</b></td><td class="Num">${Fmt(Math.ceil(SumUnits))}</td><td class="Num">${Fmt(SumReq)}</td><td class="Num">${Fmt(G.capacity)}</td></tr>`;
	});
	$(TarA).remove();
	$(TarB).append(RawBuffer);
	$(TarC).slideDown(350);
}
function ConstrResource(TarA, TarB, TarC){
let ConsBuffer = "";  const ConstrResources = SwapResources.filter((resource) => resource.ConstrVolume !== 0);
ConstrResources.forEach(Constrfilter => {
	ConsBuffer += `<tr id="ConsId${Constrfilter.id}" data-type="${Constrfilter.Type}" data-tier="${Constrfilter.Tier}" data-Style="${Constrfilter.Style}"><td>${Constrfilter.Name}</td><td style="display: none;" >${Constrfilter.Tier}</td><td style="display: none;">${Constrfilter.Type}</td><td style="display: none;" >${Constrfilter.Style}</td><td class="Num">${Fmt(Constrfilter.ConstrVolume)}</td></tr>`;
});
$(TarA).remove();
if (ConsBuffer === "") { ConsBuffer = `<tr class="EmptyRow"><td colspan="5">No construction resources yet.</td></tr>`; }
$(TarB).append(ConsBuffer);
$(TarC).slideDown(350);
}
function CalculateModules(){
	let RawBuffer = "";	let RawS = 0;	let RawL = 0; let StoreLConvert; let StoreSConvert; let StoreS = 0; let StoreL = 0; let Sstorage = 0;	let Lstorage = 0;	let Cstorage = 0;
	let SwapArray = JSON.parse(JSON.stringify(Modules));
	let multiplier = 0;	let ModNeed;	let SunPref = Number($("#SunPref").val());
	let StylePref = Number($("#StylePref").val());		let ScalePref = $("#ScalePref").is(':checked') ? 1 : 0;
	let SithPop = 0;	let GenPop = 0;		let TotPop = 0;			let NegPop = 0;		let EndPop = 0;
	let CalcEffPref = $("#CalcEffPref").is(':checked') ? 1 : 0; let CalcMod;
	$('.App02:hidden').fadeIn(500); // results columns in all three sections
	$('').fadeIn(500);

	function CalcPop(TarA, TarB, TarC){	let MathFood = 0; let MathMed = 0; let BufFood = []; let BufMed = []; let PopBuffer = ""; BufFood.length = 0;	BufMed.length = 0;
	if(GenPop !== 0){ BufFood = SwapResources.find(resource => resource.id === 18); MathFood = -Math.ceil(BufFood.InVolume+(GenPop * 2.25));
		BufFood.InVolume = MathFood; BufMed = SwapResources.find(resource => resource.id === 22); MathMed = -Math.ceil(BufMed.InVolume+(GenPop * 1.35));
		BufMed.InVolume = MathMed; PopBuffer += `<tr><td>Generic housing</td><td class="Num">${Fmt(GenPop)}</td></tr>`;
	}
	if(SithPop !== 0){ let BufVat = SwapResources.find(resource => resource.id === 42);
		let MathVat = -Math.ceil(BufVat.InVolume + (SithPop * 1.65)); BufVat.InVolume = MathVat;
		PopBuffer += `<tr><td>Sith housing</td><td class="Num">${Fmt(SithPop)}</td></tr>`;
	}
	if(SithPop !== 0 || GenPop !== 0){ SubRoutine(0); PopBuffer += `<tr><td>Total housing</td><td class="Num">${Fmt(TotPop)}</td></tr>`; }
	PopBuffer += `<tr><td>Population needed</td><td class="Num">${Fmt(NegPop)}</td></tr>`;
	$(TarA).remove();
	$(TarB).append(PopBuffer);
	$(TarC).slideDown(350);
	}
	function SubRoutine(x){
		if (x === 0) {
			filteredArray = SwapArray.filter(item => item.Type === 1 || item.Type === 3);
		} else {
			filteredArray = SwapArray;
		} let FFx;
		// Cycle Through tiers
		for(let MT = 5; MT >= -1; MT--){	
			const Filter = SwapResources.filter((resource) => resource.Tier === MT-1);
			filteredArray.forEach((ModuleItem, index) => {
				FFx = SwapResources.find(resources => resources.id === ModuleItem.OutputResource1);
				if (!FFx || FFx.OutVolume <= Math.abs(FFx.InVolume)) {
					if (ModuleItem.Tier === MT){
						if($(`#Input_M${current}_${ModuleItem.id}`).val() !== "0") {
							multiplier = $(`#Input_M${current}_${ModuleItem.id}`).val();
							//Population calculation
							if(ModuleItem.Population > 0){
								switch(ModuleItem.Race){
									case 1:
										GenPop += ModuleItem.Population * multiplier;
									break;
									case 2:
										SithPop += ModuleItem.Population * multiplier;
									break;
									default:
										GenPop += ModuleItem.Population * multiplier;
									break;
								}
								TotPop += ModuleItem.Population * multiplier;
							} else if (ModuleItem.Population < 0){ 
								NegPop += ModuleItem.Population * multiplier;
							} else {}
							if(ModuleItem.Storage){
								switch(ModuleItem.Storage){
									case 1:
										Cstorage = Math.ceil(Cstorage + Number(ModuleItem.StorageVolume) * multiplier);
									break;
									case 2:
										Sstorage = Math.ceil(Sstorage + Number(ModuleItem.StorageVolume) * multiplier);
									break;
									case 3:
										Lstorage = Math.ceil(Lstorage + Number(ModuleItem.StorageVolume) * multiplier);
									break;
									default:
									break;
								}
							}
							let InpVVal = 0; let ConVVal = 0; let OupVVal = 0;
							for (let RQ = 5; RQ >= 0; RQ--){
								//adds resources for next tier of modules to be added
								let InpR = "InputResource"+RQ; let InpV = "InputVolume"+RQ;
								let InpRVal = ModuleItem[InpR]; InpVVal = ModuleItem[InpV] * multiplier;
								let InpTar = SwapResources.find(item => item.id === InpRVal);
								if(InpTar){
									InpTar.InVolume = InpTar.InVolume + InpVVal;
								}
								//adds resources for building pool
								let ConR = "ConstResource"+RQ; let ConV = "ConstVolume"+RQ;
								let ConRVal = ModuleItem[ConR]; ConVVal = ModuleItem[ConV] * multiplier;
								let ConTar = SwapResources.find(item => item.id === ConRVal);
								if(ConTar){
									ConTar.ConstrVolume = ConTar.ConstrVolume + ConVVal;
								}	
								//adds resource to the output pile.
								let OupR = "OutputResource"+RQ; let OupV = "OutputVolume"+RQ;
								let OupRVal = ModuleItem[OupR]; let OupVVal = ModuleItem[OupV] * multiplier;
								let OupTar = SwapResources.find(item => item.id === OupRVal);
								if(OupTar){
									if(CalcEffPref === 1){
										CalcMod = 1 + (1 * ModuleItem.MaxEfficiency);
									} else {
										CalcMod = 1;
									}
									if(OupTar.id === 1){
										OupTar.OutVolume = Math.ceil((OupTar.OutVolume + (OupVVal * CalcMod) /100) * SunPref);
									} else {
										OupTar.OutVolume = Math.ceil(OupTar.OutVolume + (OupVVal * CalcMod));
									}
								}
							}
						}
					}
				}
			});
			const filteredResources = SwapResources.filter((resource) => resource.Tier === MT-1 && resource.InVolume !== 0);
			filteredResources.forEach(filter => {
				let AdModule = SwapArray.find(item => item.OutputResource1 === filter.id && item.Style === StylePref);
				if (!AdModule) {
					AdModule = SwapArray.find(item => item.OutputResource1 === filter.id);
				}
				if (AdModule) {
				let Modbuffer = Math.abs(filter.InVolume);
				let ModNeed;
				if(CalcEffPref === 1){
					CalcMod = 1 + (1 * AdModule.MaxEfficiency);
				} else {
					CalcMod = 1;
				}
				if(filter.id === 1){
					ModNeed = Math.ceil(Modbuffer / (((AdModule.OutputVolume1 * CalcMod) / 100) * SunPref ));
				} else {
					ModNeed = Math.ceil(Modbuffer / AdModule.OutputVolume1 * CalcMod);
				}
				if(ScalePref === 0){
					let ModGrab = document.getElementById(`Input_M${current}_`+AdModule.id).value;
					if(ModGrab < ModNeed){
						$(`#Input_M${current}_${AdModule.id}`).val(ModNeed);
					}
				} else { 
				$(`#Input_M${current}_${AdModule.id}`).val(ModNeed); }
					$(`#Input_M${current}_${AdModule.id}`).parent().parent().slideDown(350);				
				}
			});
		}
	}
	SubRoutine(1);
	CalcPop('#PopulationContent tbody tr', '#PopulationContent tbody', '#PopulationContainer div');
	NormalResources('#CalcContent tbody', '#rch', '#CalcContainer div');
	RawResource('#RawContent tbody tr', '#RawContent tbody', '#RawContainer div', Sstorage, Lstorage, Cstorage);
	ConstrResource('#ConstructionContent tbody tr', '#ConstructionContent tbody','#ConstructionContainer div');
	SwapResources = JSON.parse(JSON.stringify(resources));
}
function ExportData() {
    var data = {};
    $(".TabData").find("input, select, textarea").each(function () {
        var firstClass = $(this).attr("class")?.split(" ")[0];
        // Module dropdowns are just pickers (their placeholder is disabled, so their value reads as null); don't save them
        if (firstClass && !$(this).is(".ModuleSelect")) {
            if ($(this).is(":checkbox")) {
                data[firstClass] = $(this).prop("checked");
            } else if ($(this).is(":radio")) {
                if ($(this).prop("checked")) {
                    data[firstClass] = $(this).val();
                }
            } else {
                data[firstClass] = $(this).val();
            }
        }
    });
    $(".Op2").find("input, select").each(function () {
        var fieldId = $(this).attr("id");
        if (fieldId && fieldId !== "AutoCalc") {
            if ($(this).is(":checkbox")) {
                data[fieldId] = $(this).prop("checked") ? "1" : "0";
            } else {
                data[fieldId] = $(this).val();
            }
        }
    });
    var jsonString = JSON.stringify(data);
    var compressed = LZString.compressToBase64(jsonString);
    $("#StringID").val(compressed);
}
function ImportData() {
    var compressed = $("#StringID").val();
    if (!compressed) return;

    var jsonString = LZString.decompressFromBase64(compressed);
    if (!jsonString){ alert("Decoding failed: invalid data."); return; }
    var data = JSON.parse(jsonString);
    $.each(data, function (className, value) {
        var field = $("." + className);
        if (field.length && !field.is(".ModuleSelect")) { // older codes saved the module dropdown as null; ignore it
            if (field.is(":checkbox")) {
                field.prop("checked", value);
            } else if (field.is(":radio")) {
                $('input[name="' + field.attr("name") + '"][value="' + value + '"]').prop("checked", true); // Import selected radio buttons
            } else {
                field.val(value);
            }
            if (!field.is(":checkbox") && !field.is(":radio")) {
                var numericVal = Number(field.val());
                if (!isNaN(numericVal) && numericVal > 0) {
                    var gp = field.parent().parent();
                    if (gp.is("tr")) {
                        gp.fadeIn(200);
                    }
                }
            }
        }
    });
    $.each(data, function (fieldId, value) {
        var field = $("#" + fieldId);
        if (field.length) {
            if (field.is(":checkbox")) {
                field.prop("checked", value === true || value === "1" || value === 1); // "1"/"0" from the old dropdowns
            } else {
                field.val(value);
            }
        }
    });
}
