import { describe, expect, it } from 'vitest';
import { contentItems, redakcyjneTresci } from '../../data/siteData';
import { policzMaterialyDoPublikacji } from './workflowPublikacji';

describe('kolejka publikacji', () => {
  it('pomija publikacje oraz pomysły, liczy szkice, zaplanowane i gotowe', () => {
    expect(policzMaterialyDoPublikacji([{ status:'published' }, { status:'idea' }, { status:'draft' }, { status:'scheduled' }, { status:'ready' }])).toBe(3);
  });
  it('uwzględnia publikację na wszystkich platformach', () => {
    expect(policzMaterialyDoPublikacji([{ status:'ready', publications:[{ id:'strona', nazwaPlatformy:'Strona', status:'published' }] }])).toBe(0);
  });
  it('dla bieżących danych wyklucza cztery opublikowane i uwzględnia szkic redakcyjny', () => {
    expect(policzMaterialyDoPublikacji(contentItems)).toBe(0);
    expect(policzMaterialyDoPublikacji([...contentItems, ...redakcyjneTresci])).toBe(1);
  });
});
