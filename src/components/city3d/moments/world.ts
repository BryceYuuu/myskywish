import type {Moment} from './types';
import {harbours} from './world-harbours';
import {arcades} from './world-arcades';
import {east} from './world-east';
import {europe} from './world-europe';
import {inland} from './world-inland';
export const world: Record<string, Moment> = {...harbours, ...arcades, ...east, ...europe, ...inland};

export {worldWear as wardrobe} from '../carving/world-wear';
export {worldCraft as displays} from '../carving/world-craft';
