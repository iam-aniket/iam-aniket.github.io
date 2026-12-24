import { Component } from 'react'

/** Switches to the static view when the interactive code fails to download or render. */
export default class ExperienceBoundary extends Component {
    state = { failed: false }

    static getDerivedStateFromError() {
        return { failed: true }
    }

    componentDidCatch(error) {
        console.error('The interactive view failed.', error)
        this.props.onFailure()
    }

    render() {
        return this.state.failed ? null : this.props.children
    }
}
