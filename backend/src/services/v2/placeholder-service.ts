export class PlaceholderService {
  getSample(): Record<string, unknown> {
    return { id: 'sample', title: 'v2 sample', description: 'This is a v2 stub response' };
  }
}

export default new PlaceholderService();

// TODO: Implement real v2 services wired to data layer
