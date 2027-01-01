export const folders={estate:'Ingatlan',auto:'Autókereskedés',dining:'Vendéglátás',finance:'Pénzügy',office:'Ügyvédi iroda',health:'Egészségügy',beauty:'Szépségápolás',build:'Építőipar',other:'Egyéb'};
export const pageSize=12;
export const normalizeSearch=s=>s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
