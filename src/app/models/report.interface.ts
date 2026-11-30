import {
    AllHouseEffectInterface,
    BhavaEffectsReqBodyInterface,
    KarakamshaResultsInterface,
} from './bhava-effects.interface';
import { BhavaLordAndShadBalaResBody } from './bhava-lord-effects.interface';
import { UpagrahasNKarakamshasResBody } from './upagrahas.interface';

export interface IUpagrahasNKarakamshasReqBody {
    ascendant: string;
    dhuma: string;
    vyatipata: string;
    parivesha: string;
    indrachapa: string;
    upaketu: string;
    gulika: string;
    pranapada: string;
}

export interface IUpagrahasNKarakamshasResBody {
    upagraha: string;
    effects: string[];
}

export interface IUpagrahasForReportResBody {
    upagrahaEffects: IUpagrahasNKarakamshasResBody[];
    placements: IUpagrahasNKarakamshasReqBody;
}

export interface ReportBhavaEffectsInterface {
    allHouseEffects: AllHouseEffectInterface[];
    zeroProportion: number;
    proportions: number[];
    generalEffects: string[];
    karakamshaResults: KarakamshaResultsInterface[];
    horoscope: BhavaEffectsReqBodyInterface;
}

export interface ReportInterface {
    result: ReportBhavaEffectsInterface;
    bhavaLordsResults: BhavaLordAndShadBalaResBody;
    upagrahaRes: IUpagrahasForReportResBody;
}

export interface ReportReqInterface {
    birthDateTime: string;
    latitude: number;
    longitude: number;
}
