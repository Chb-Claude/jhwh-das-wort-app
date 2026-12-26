import SwiftUI

struct Tagesvers: Decodable {
    let k: String
    let ref: String
    let text: String

    static let ersatz = Tagesvers(k: "19-23-1", ref: "Psalm 23,1", text: "Der HERR ist mein Hirte; mir wird nichts mangeln.")

    static func laden(_ url: URL?) -> [Tagesvers] {
        guard let url, let data = try? Data(contentsOf: url),
              let liste = try? JSONDecoder().decode([Tagesvers].self, from: data), !liste.isEmpty else { return [ersatz] }
        return liste
    }

    /// Gleiche Rechnung wie in src/tagesvers.js: Kalendertage seit 1970
    static func fuer(_ datum: Date, in liste: [Tagesvers], zone: TimeZone = .current) -> Tagesvers {
        var ort = Calendar(identifier: .gregorian)
        ort.timeZone = zone
        var utc = Calendar(identifier: .gregorian)
        utc.timeZone = TimeZone(secondsFromGMT: 0)!
        let mitternacht = utc.date(from: ort.dateComponents([.year, .month, .day], from: datum)) ?? datum
        return liste[Int(mitternacht.timeIntervalSince1970 / 86400) % liste.count]
    }
}

enum Groesse { case klein, mittel, gross, sperrbildschirm, zeile }

struct TagesversAnsicht: View {
    @Environment(\.colorScheme) private var schema
    let vers: Tagesvers
    let groesse: Groesse

    private var gold: Color {
        schema == .dark ? Color(red: 0.88, green: 0.71, blue: 0.38) : Color(red: 0.56, green: 0.38, blue: 0.06)
    }
    private var schrift: CGFloat {
        switch groesse {
        case .klein: return 15
        case .mittel: return 18
        default: return 25
        }
    }

    var body: some View {
        switch groesse {
        case .zeile:
            Text(vers.ref)
        case .sperrbildschirm:
            VStack(alignment: .leading, spacing: 1) {
                Text(vers.ref).font(.system(size: 12, weight: .semibold))
                Text(vers.text).font(.system(size: 13, design: .serif)).minimumScaleFactor(0.75)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        default:
            VStack(alignment: .leading, spacing: 6) {
                if groesse != .klein {
                    Text("Vers des Tages").font(.system(size: 12, weight: .semibold)).foregroundStyle(.secondary)
                }
                Text(vers.text)
                    .font(.system(size: schrift, design: .serif))
                    .lineSpacing(groesse == .gross ? 4 : 1)
                    .minimumScaleFactor(0.55)
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: groesse == .gross ? .leading : .topLeading)
                Text(vers.ref).font(.system(size: groesse == .gross ? 15 : 12, weight: .bold)).foregroundStyle(gold).lineLimit(1).minimumScaleFactor(0.7)
            }
        }
    }
}
