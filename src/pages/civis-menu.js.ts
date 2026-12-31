import {bindMenu} from '../client/navigation.js';
export function GET(){
 return new Response('window.civisMenu = '+bindMenu.toString()+';', {headers:{'Content-Type':'text/javascript; charset=utf-8'}});
}
