import type { Game } from '@/models/Game'
import type { Row } from '@/models/Row'
import type { Winner } from '@/models/Winner'
import { DateTime } from 'luxon'

export interface NameAndValue {
  name: string
  value: number
}

export interface WinnerAndLoser {
  winner: NameAndValue
  loser: NameAndValue
  diff: number
}

export class Stats {
  games: Game[]

  constructor(games: Game[]) {
    this.games = games
  }

  players(): string[] {
    const allNames = this.games?.flatMap((game) => game.playerNames).map((name) => name.trim())
    const uniques = new Set(allNames)
    return [...uniques].sort()
  }

  private playerRows = (player: string): Row[] => {
    return this.games.flatMap((game) => game.rows.filter((row) => row.player.trim() === player))
  }

  private playerGameSums = (player: string): number[] => {
    return this.playerRows(player).map((row) => row.sum)
  }

  private frequencies = (arr: (string | number | null)[]): NameAndValue[] => {
    const filteredArr = arr.filter((item): item is string | number => item !== null)
    const reduced = filteredArr.reduce((a, v) => {
      a[v] = (a[v] ?? 0) + 1
      return a
    }, {} as Record<string | number, number>)
    const entries = Object.entries(reduced)
    return entries.map((entry) => ({ name: entry[0], value: Number(entry[1]) }))
  }

  private sortByValue = (nameAndValues: NameAndValue[]) => {
    return nameAndValues.sort((a, b) => b.value - a.value)
  }

  maxPoints = (player: string | undefined): number | undefined => {
    if (!player) return
    return Math.max(...this.playerGameSums(player))
  }

  minPoints = (player: string | undefined): number | undefined => {
    if (!player) return
    return Math.min(...this.playerGameSums(player))
  }

  numberOfGames = (player: string | undefined): number | undefined => {
    if (!player) return
    return this.playerRows(player).length
  }

  averagePoints = (player: string | undefined): number | undefined => {
    if (!player) return
    const sums = this.playerGameSums(player)
    return Math.round(sums.reduce((a, b) => a + b) / sums.length)
  }

  setAverages = (player: string | undefined): number[] | undefined => {
    if (!player) return
    const rows = this.playerRows(player)
    const keys: (keyof Row)[] = ['ss', 'sl', 'll', 'sss', 'ssl', 'sll', 'lll']
    return keys.map((key) => {
      const values = rows.map((row) => Number(row[key]))
      return Math.round(values.reduce((a, b) => a + b, 0) / rows.length)
    })
  }

  setLeagues = () => {
    const helper = (set: string) => {
      const field = (row: Row) => {
        switch (set) {
          case 'ss':
            return row.ss
          case 'sl':
            return row.sl
          case 'll':
            return row.ll
          case 'sss':
            return row.sss
          case 'ssl':
            return row.ssl
          case 'sll':
            return row.sll
          default:
            return row.lll
        }
      }

      const namesAndPoints = this.games.flatMap((game) =>
        game.rows.map((row) => {
          return { name: row.player, value: field(row) }
        })
      )
      return this.sortByValue(namesAndPoints)
    }

    return {
      ss: helper('ss'),
      sl: helper('sl'),
      ll: helper('ll'),
      sss: helper('sss'),
      ssl: helper('ssl'),
      sll: helper('sll'),
      lll: helper('lll')
    }
  }

  setMaxes = (player: string | undefined): number[] | undefined => {
    if (!player) return
    const rows = this.playerRows(player)
    return [
      Math.max(...rows.map((row) => Number(row.ss))),
      Math.max(...rows.map((row) => Number(row.sl))),
      Math.max(...rows.map((row) => Number(row.ll))),
      Math.max(...rows.map((row) => Number(row.sss))),
      Math.max(...rows.map((row) => Number(row.ssl))),
      Math.max(...rows.map((row) => Number(row.sll))),
      Math.max(...rows.map((row) => Number(row.lll)))
    ]
  }

  placements = (player: string | undefined): number[] | undefined => {
    if (!player) return

    const placement = (game: Game) => {
      const sorted = game.rows.sort((a, b) => a.sum - b.sum)
      return sorted.findIndex((row) => row.player === player)
    }

    const placements = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    const gamesWithPlayer = this.games.filter((game) => game.playerNames.includes(player))
    const gamePlacements = gamesWithPlayer.map((game) => placement(game))
    gamePlacements.forEach((pl) => placements[pl]++)
    return placements.slice(0, 5)
  }

  playerAverages = (): NameAndValue[] => {
    return this.players()
      .filter((player) => (this.numberOfGames(player) ?? 0) >= 5)
      .map((player) => ({ name: player, value: this.averagePoints(player) ?? 0 }))
      .sort((a, b) => b.value - a.value)
  }

  winners = (): NameAndValue[] => {
    const winners = this.games.map((game) => game.winner.name.trim())
    const frequencies = this.frequencies(winners)
    return this.sortByValue(frequencies)
  }

  latest = (n: number): Game[] => {
    return [...this.games].sort((a, b) => b.date.localeCompare(a.date)).slice(0, n)
  }

  lowests = (): Winner[] => {
    const winners = this.games.map((game) => game.winner)
    return winners.sort((a, b) => a.points - b.points)
  }

  highests = (): NameAndValue[] => {
    const playerSums = this.games.flatMap((game) =>
      game.rows.map((row) => ({ name: row.player, value: row.sum }))
    )
    return this.sortByValue(playerSums)
  }

  highestHand = (): NameAndValue[] => {
    const highestInRow = (row: Row) =>
      Math.max(row.ss, row.sl, row.ll, row.sss, row.ssl, row.sll, row.lll)
    const rows = this.games.flatMap((game) =>
      game.rows.map((row) => ({ name: row.player, value: highestInRow(row) }))
    )
    return this.sortByValue(rows)
  }

  mostPlayed = (): NameAndValue[] => {
    const players = new Set(
      this.games.flatMap((game) => game.playerNames.map((player) => player.trim()))
    )
    const playersAndGameCount = [...players].map((player) => {
      const gamesWithPlayer = this.games.filter((game) =>
        game.playerNames.map((player) => player.trim()).includes(player)
      ).length
      return { name: player, value: gamesWithPlayer }
    })
    return this.sortByValue(playersAndGameCount)
  }

  highestDiff = (): WinnerAndLoser[] => {
    const winnerAndPoints = (game: Game): NameAndValue => ({
      name: game.winner.name,
      value: game.winner.points
    })
    const loserAndPoints = (game: Game): NameAndValue => {
      const sortedSums = game.rows.map((row) => ({ name: row.player, value: row.sum }))
      return this.sortByValue(sortedSums)[0]
    }
    const gameDiff = (game: Game): WinnerAndLoser => {
      const winner = winnerAndPoints(game)
      const loser = loserAndPoints(game)
      return { winner: winner, loser: loser, diff: loser.value - winner.value }
    }
    const diffs = this.games.map((game) => gameDiff(game))
    return diffs.sort((a, b) => b.diff - a.diff)
  }

  calendar = (): NameAndValue[] => {
    const dates = this.games.map((game) => DateTime.fromISO(game.date).toFormat('yyyy-MM')).sort()
    const frequencies = this.frequencies(dates)
    return frequencies.sort((a, b) => a.name.localeCompare(b.name))
  }

  weekdays = (): NameAndValue[] => {
    const entries = this.games.map((game) => {
      const dt = DateTime.fromISO(game.date)
      return { weekday: dt.weekday, name: dt.weekdayLong! }
    })
    const reduced = entries.reduce(
      (acc, { weekday, name }) => {
        if (!acc[weekday]) acc[weekday] = { name, value: 0 }
        acc[weekday].value++
        return acc
      },
      {} as Record<number, NameAndValue>
    )
    return Object.entries(reduced)
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([, entry]) => entry)
  }
}
